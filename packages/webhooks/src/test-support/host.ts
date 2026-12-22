import { Cause, ConfigProvider, Context, Effect, Exit, Layer, Redacted } from "effect";
import { HttpServer } from "effect/http";
import { RpcGroup } from "effect/rpc";
import { Migrator, SqlClient } from "effect/sql";
import { TestClock } from "effect/testing";
import { CLOCK_OVERRIDE_SETTING } from "pg-boss";
import { JobsClientFactory } from "@shivaedev/jobs/server/JobsClientFactory.ts";
import { pgBossSchema } from "@shivaedev/jobs/server/schema.ts";
import { pgBossLayer } from "@shivaedev/jobs/server/service.ts";
import { appHost } from "@shivaedev/server/appDatabase.ts";
import { makePgBossTesting, type PgBossTesting } from "@shivaedev/test-kits/jobs/testing.ts";
import { PostgresTestDatabase } from "@shivaedev/test-sql/server/database.ts";
import { type LogRecorder, logRecorder } from "@shivaedev/test-story/server/logRecorder.ts";
import type { otlpReceiver } from "@shivaedev/test-story/server/otlpReceiver.ts";
import { webhookReceiptRetention } from "#server/receiptRetention.ts";
import { webhookRoute } from "#server/route.ts";
import { WebhookReceiptsSchema } from "#server/WebhookReceiptsSchema.ts";
import { webhookReceipts } from "#server/webhookReceipts.ts";
import { auditQueue, github, issueQueue, Jobs, MAX_BODY_BYTES, WEBHOOK_SECRET } from "#test/fixture.ts";
import { issueLedger, type LedgerWatch, ledgerEvents, ledgerListener, ledgerWatch } from "#test/issueLedger.ts";
import { resourceEvents } from "#test/resourceEvents.ts";
import { TIMESTAMPED_SECRET, timestampedSource } from "#test/timestampedSource.ts";

export interface HandledJob {
	readonly id: string;
	readonly issue: number;
	readonly queue: string;
}

export interface Sent {
	readonly body: string;
	readonly signature: string | null;
}

export interface InboxState {
	readonly answers: string[];
	firstReceiptUpdateFails: boolean;
	readonly handled: HandledJob[];
	readonly ledger: LedgerWatch;
	readonly logs: LogRecorder;
	mode: "check" | undefined;
	receiptsSchema: string | undefined;
	receiver?: Effect.Success<ReturnType<typeof otlpReceiver>>;
	readonly resourceLifecycle: string[];
	readonly sent: Sent[];
	signingKey: string | undefined;
	startsAtOnce: boolean;
	testing: PgBossTesting | undefined;
	url: string;
}

export const retention = webhookReceiptRetention({ olderThan: "30 days" });

export const inboxState = Effect.fnUntraced(function* () {
	const state: InboxState = {
		answers: [],
		firstReceiptUpdateFails: false,
		handled: [],
		ledger: ledgerWatch(),
		logs: yield* logRecorder,
		mode: undefined,
		receiptsSchema: undefined,
		resourceLifecycle: [],
		sent: [],
		signingKey: WEBHOOK_SECRET,
		startsAtOnce: true,
		testing: undefined,
		url: "",
	};
	return state;
});

export function loggedLines(state: InboxState) {
	return state.logs.logs.map(({ annotations, cause, level, message }) => ({ annotations, cause: Cause.pretty(cause), level, message }));
}

function recordHandled(state: InboxState, queue: string) {
	return ({ number }: { readonly number: number }, job: { readonly id: string }) =>
		Effect.sync(() => {
			state.handled.push({ id: job.id, issue: number, queue });
		});
}

function hostLayer(state: InboxState) {
	return Layer.unwrap(
		Effect.gen(function* () {
			const { url } = yield* PostgresTestDatabase;
			const outside = yield* SqlClient.SqlClient;
			const clock = yield* TestClock.testClockWith(Effect.succeed);
			const databaseUrl = new URL(Redacted.value(url));
			// Transactional enqueues use the host SQL pool, which must opt into pg-boss's controlled database clock too.
			databaseUrl.searchParams.set("options", `-c ${CLOCK_OVERRIDE_SETTING}=on`);
			const registeredSources = {
				github: { ...github, events: { ...github.events, ...ledgerEvents, ...resourceEvents(state.resourceLifecycle, outside) } },
				timestamped: timestampedSource,
			};
			const signingEnvironment = {
				...(state.receiver === undefined
					? {}
					: { "OTEL_BSP_MAX_EXPORT_BATCH_SIZE": "1", "OTEL_EXPORTER_OTLP_ENDPOINT": state.receiver.url, "OTEL_EXPORTER_OTLP_PROTOCOL": "http/json" }),
				...(state.signingKey === undefined ? {} : { "WEBHOOK_SECRET": state.signingKey }),
				"TIMESTAMPED_WEBHOOK_SECRET": TIMESTAMPED_SECRET,
			};
			return appHost({
				application: Effect.gen(function* () {
					const sql = yield* SqlClient.SqlClient;
					const testing = makePgBossTesting({ clock });
					state.testing = testing;
					const clientLayer = pgBossLayer({
						connectionString: url,
						migrate: false,
						schedule: false,
						supervise: false,
					}).pipe(Layer.provide(Layer.succeed(JobsClientFactory, testing.clientFactory)));
					const jobs = Jobs.layer({
						jobs: [issueQueue.handle(recordHandled(state, issueQueue.name)), auditQueue.handle(recordHandled(state, auditQueue.name)), retention],
					}).pipe(Layer.provide(clientLayer));
					return {
						config: { maxBodySize: MAX_BODY_BYTES, port: 0 },
						group: RpcGroup.make(),
						handlers: Layer.empty,
						policy: "loopback" as const,
						routes: webhookRoute({
							basePath: "/hooks",
							jobs: Jobs,
							sources: registeredSources,
						}).pipe(Layer.provide(jobs), Layer.provide(Layer.succeed(SqlClient.SqlClient, sql))),
						services: Layer.mergeAll(jobs, issueLedger, ledgerListener(state.ledger)),
					};
				}),
				config: { clock, databaseUrl: Redacted.make(databaseUrl.toString()) },
				migrations: {
					components: [pgBossSchema(), webhookReceipts()],
					loader: Migrator.fromRecord({}),
					...(state.mode === undefined ? {} : { mode: state.mode }),
				},
				postgresSettings: {},
			}).pipe(
				Layer.provide(ConfigProvider.layer(ConfigProvider.fromEnv({ env: signingEnvironment }))),
				Layer.provide(state.logs.layer),
				Layer.provide(Layer.succeed(WebhookReceiptsSchema, state.receiptsSchema)),
			);
		}),
	);
}

export const startHost = Effect.fnUntraced(function* (state: InboxState) {
	const services = yield* Layer.build(hostLayer(state));
	state.url = HttpServer.formatAddress(Context.get(services, HttpServer.HttpServer).address);
});

export const hostStart = Effect.fnUntraced(function* (state: InboxState) {
	const exit = yield* Effect.exit(startHost(state));
	if (Exit.isSuccess(exit)) {
		return "started";
	}
	const [error] = Cause.prettyErrors(exit.cause);
	return `refused to start with ${error?.name}: ${error?.message}`;
});
