import { type ByteSize, Cause, ConfigProvider, Context, Deferred, Effect, type Fiber, Layer, Logger, Redacted, References, Tracer } from "effect";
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
import type { otlpReceiver } from "@shivaedev/test-story/server/otlpReceiver.ts";
import { type SpanRecorder, spanRecorder } from "@shivaedev/test-story/server/spanRecorder.ts";
import { webhookReceiptRetention } from "#server/receiptRetention.ts";
import { webhookRoute } from "#server/route.ts";
import { webhookReceipts } from "#server/webhookReceipts.ts";
import { deliveryQueue, type HandledDelivery } from "#test/deliveryMetadata.ts";
import { auditQueue, issueQueue, Jobs, MAX_BODY_BYTES, RETENTION_AGE, RETENTION_BATCH_SIZE, sources, WEBHOOK_SECRET } from "#test/fixture.ts";
import { issueLedger, type LedgerWatch, ledgerEvents, ledgerListener, ledgerWatch } from "#test/issueLedger.ts";
import { mappingResources, resourceEvent } from "#test/mappingResources.ts";
import { senderPreferences } from "#test/senderCheck.ts";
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
	readonly deliveries: HandledDelivery[];
	firstReceiptUpdateFails: boolean;
	readonly handled: HandledJob[];
	host: Fiber.Fiber<void, unknown> | undefined;
	readonly ledger: LedgerWatch;
	readonly logs: Array<{ readonly annotations: unknown; readonly cause: string; readonly level: string; readonly message: unknown }>;
	mode: "check" | "wait" | undefined;
	receiptsSchema: string | undefined;
	receiver?: Effect.Success<ReturnType<typeof otlpReceiver>>;
	readonly resources: ReturnType<typeof mappingResources>;
	routeMaxBodySize: ByteSize.ByteSize | undefined;
	readonly sent: Sent[];
	signingKey: string | undefined;
	readonly telemetry: SpanRecorder;
	testing: PgBossTesting | undefined;
	url: string;
	readonly waiting: Deferred.Deferred<readonly string[]>;
}

// The kit's isolated database holds one receipts table, so the retention schedule follows the schema a story chooses.
export function retentionOf(state: InboxState) {
	return webhookReceiptRetention({ batchSize: RETENTION_BATCH_SIZE, olderThan: RETENTION_AGE, schema: state.receiptsSchema });
}

export const inboxState = Effect.fnUntraced(function* (mode: InboxState["mode"]) {
	const state: InboxState = {
		answers: [],
		deliveries: [],
		firstReceiptUpdateFails: false,
		handled: [],
		host: undefined,
		ledger: ledgerWatch(),
		logs: [],
		mode,
		receiptsSchema: undefined,
		resources: mappingResources(),
		routeMaxBodySize: undefined,
		sent: [],
		signingKey: WEBHOOK_SECRET,
		telemetry: yield* spanRecorder,
		testing: undefined,
		url: "",
		waiting: Deferred.makeUnsafe(),
	};
	return state;
});

function pendingNames(annotations: Readonly<Record<string, unknown>>) {
	const pending = annotations.pendingComponents;
	return Array.isArray(pending) ? pending.map((component: { readonly name?: unknown }) => String(component.name)) : [];
}

function hostLogger(state: InboxState) {
	return Logger.make(({ cause, fiber, logLevel, message }) => {
		const annotations = fiber.getRef(References.CurrentLogAnnotations);
		state.logs.push({ annotations, cause: Cause.pretty(cause), level: logLevel, message });
		if (JSON.stringify(message).includes("Waiting for database migrations")) {
			Deferred.doneUnsafe(state.waiting, Effect.succeed(pendingNames(annotations)));
		}
	});
}

function recordHandled(state: InboxState, queue: string) {
	return ({ number }: { readonly number: number }, job: { readonly id: string }) =>
		Effect.sync(() => {
			state.handled.push({ id: job.id, issue: number, queue });
		});
}

function recordDelivery(state: InboxState) {
	return (payload: typeof deliveryQueue.schema.Type, job: { readonly id: string }) =>
		Effect.sync(() => {
			state.deliveries.push({ jobId: job.id, payload });
			state.handled.push({ id: job.id, issue: payload.number, queue: deliveryQueue.name });
		});
}

export function hostLayer(state: InboxState) {
	return Layer.unwrap(
		Effect.gen(function* () {
			const { url } = yield* PostgresTestDatabase;
			const clock = yield* TestClock.testClockWith(Effect.succeed);
			const databaseUrl = new URL(Redacted.value(url));
			// Transactional enqueues use the host SQL pool, which must opt into pg-boss's controlled database clock too.
			databaseUrl.searchParams.set("options", `-c ${CLOCK_OVERRIDE_SETTING}=on`);
			const registeredSources = {
				github: {
					...sources.github,
					events: { ...sources.github.events, ...ledgerEvents, "resource_issues": resourceEvent(state.resources) },
				},
				mirror: sources.github,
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
						useListenNotify: true,
					}).pipe(Layer.provide(Layer.succeed(JobsClientFactory, testing.clientFactory)));
					const jobs = Jobs.layer({
						jobs: [
							issueQueue.handle(recordHandled(state, issueQueue.name)),
							auditQueue.handle(recordHandled(state, auditQueue.name)),
							deliveryQueue.handle(recordDelivery(state)),
							retentionOf(state),
						],
					}).pipe(Layer.provide(clientLayer));
					return {
						config: { maxBodySize: MAX_BODY_BYTES, port: 0 },
						group: RpcGroup.make(),
						handlers: Layer.empty,
						policy: "loopback" as const,
						routes: webhookRoute({
							basePath: "/hooks",
							jobs: Jobs,
							maxBodySize: state.routeMaxBodySize,
							receiptsSchema: state.receiptsSchema,
							sources: registeredSources,
						}).pipe(Layer.provide(jobs), Layer.provide(Layer.succeed(SqlClient.SqlClient, sql))),
						services: Layer.mergeAll(jobs, senderPreferences, issueLedger, ledgerListener(state.ledger)),
					};
				}),
				config: { clock, databaseUrl: Redacted.make(databaseUrl.toString()) },
				migrations: {
					components: [pgBossSchema(), webhookReceipts({ schema: state.receiptsSchema })],
					loader: Migrator.fromRecord({}),
					...(state.mode === undefined ? {} : { mode: state.mode }),
					...(state.mode === "wait" ? { pollInterval: "10 millis" } : {}),
				},
				postgresSettings: {},
			}).pipe(
				Layer.provide(ConfigProvider.layer(ConfigProvider.fromEnv({ env: signingEnvironment }))),
				Layer.provide(Layer.succeed(Tracer.Tracer, state.telemetry.tracer)),
				Layer.provide(Logger.layer([hostLogger(state)])),
			);
		}),
	);
}

export const startHost = Effect.fnUntraced(function* (state: InboxState) {
	const services = yield* Layer.build(hostLayer(state));
	state.url = HttpServer.formatAddress(Context.get(services, HttpServer.HttpServer).address);
});
