import { Cause, ConfigProvider, Effect, ErrorReporter, Layer, Redacted, type Scope } from "effect";
import { FetchHttpClient, HttpServer } from "effect/http";
import * as NetAddress from "effect/net/NetAddress";
import { RpcClient, RpcSerialization } from "effect/rpc";
import { Migrator, SqlClient } from "effect/sql";
import { TestClock } from "effect/testing";
import { JobsClientFactory } from "@shivaedev/jobs/server/JobsClientFactory.ts";
import { pgBossSchema } from "@shivaedev/jobs/server/schema.ts";
import { makePgBossTesting } from "@shivaedev/test-kits/jobs/testing.ts";
import { PostgresTestDatabase } from "@shivaedev/test-sql/server/database.ts";
import { withIsolatedDatabase } from "@shivaedev/test-sql/server/withIsolatedDatabase.ts";
import { type LogRecorder, logRecorder } from "@shivaedev/test-story/server/logRecorder.ts";
import { type OtlpSpan, otlpReceiver } from "@shivaedev/test-story/server/otlpReceiver.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import type { AppDescription } from "#AppDescription.ts";
import { appModules } from "#appModules.ts";
import { migrateApp } from "#migrateApp.ts";
import { indexingModule, Publisher, PublishingApi, publishingModule } from "#test/modules/jobs.ts";
import { MemberCardsApi, memberCardsModule } from "#test/modules/memberCards.ts";
import { postgres, testDatabase } from "#test/postgres.ts";
import { spanAttribute } from "#test/spanAttribute.ts";
import { webHost } from "#webHost.ts";
import { workerHost } from "#workerHost.ts";

interface State {
	collector?: { readonly untilSpan: (name: string) => Effect.Effect<OtlpSpan, unknown> };
	readonly env: Record<string, string>;
	replaced: boolean;
	readonly reported: Cause.Cause<unknown>[];
	schema?: string;
	readonly sender: ReturnType<typeof makePgBossTesting>;
	sensitiveKeys?: readonly string[];
	readonly testing: ReturnType<typeof makePgBossTesting>;
	url: string;
	readonly webLogs: LogRecorder;
	readonly workerLogs: LogRecorder;
}

export const moduleWorkers = storyKit({
	after: {
		configured: Effect.fnUntraced(function* (state) {
			const database = yield* PostgresTestDatabase;
			const settings = ConfigProvider.layer(
				ConfigProvider.fromEnv({ env: { ...state.env, "DATABASE_URL": Redacted.value(database.url), "PORT": "0" } }),
			);
			function describedFor({ clientFactory }: ReturnType<typeof makePgBossTesting>) {
				return {
					database: {},
					jobs: { runIn: "worker", ...(state.schema === undefined ? {} : { schema: state.schema }) },
					modules: appModules([publishingModule, indexingModule, memberCardsModule]),
					replacements: Layer.merge(
						Layer.succeed(JobsClientFactory, clientFactory),
						state.replaced ? Layer.succeed(Publisher, (title) => Effect.succeed(`Replacement: ${title}`)) : Layer.empty,
					),
					...(state.sensitiveKeys === undefined ? {} : { sensitiveKeys: state.sensitiveKeys }),
				} as const satisfies AppDescription;
			}
			yield* migrateApp(describedFor(state.testing)).pipe(Effect.provide(settings));
			const host = yield* Layer.build(
				webHost(describedFor(state.sender), Effect.succeed({ policy: "loopback" })).pipe(Layer.provide([state.webLogs.layer, settings])),
			);
			const server = yield* HttpServer.HttpServer.pipe(Effect.provideContext(host));
			if (!NetAddress.isInetAddress(server.address)) {
				return yield* Effect.die("Expected TCP address");
			}
			state.url = `http://127.0.0.1:${server.address.port}/rpc`;
			const reporter = ErrorReporter.make(({ cause }) => {
				state.reported.push(cause);
			});
			yield* Layer.build(
				workerHost(describedFor(state.testing)).pipe(Layer.provide([state.workerLogs.layer, ErrorReporter.layer([reporter]), settings])),
			);
		}),
	},
	around: withIsolatedDatabase,
	clock: "test",
	*create(): Effect.fn.Return<State, never, Scope.Scope> {
		const clock = yield* TestClock.testClockWith(Effect.succeed);
		return {
			env: {},
			replaced: false,
			reported: [],
			sender: makePgBossTesting({ clock }),
			testing: makePgBossTesting({ clock }),
			url: "",
			webLogs: yield* logRecorder,
			workerLogs: yield* logRecorder,
		};
	},
	layer: postgres,
	name: "module workers",
	runIf: testDatabase,
	stages: ["configured"],
	verbs: (state, story) => {
		function client() {
			return RpcClient.make(PublishingApi).pipe(
				Effect.provide(RpcClient.layerProtocolHttp({ url: state.url }).pipe(Layer.provide([FetchHttpClient.layer, RpcSerialization.layerNdjson]))),
			);
		}
		function members() {
			return RpcClient.make(MemberCardsApi).pipe(
				Effect.provide(RpcClient.layerProtocolHttp({ url: state.url }).pipe(Layer.provide([FetchHttpClient.layer, RpcSerialization.layerNdjson]))),
			);
		}
		function workerLogs(message: string) {
			return state.workerLogs.logs
				.map(({ cause, message: logged }) => ({ cause, message: Array.isArray(logged) ? logged : [logged] }))
				.filter((entry) => entry.message[0] === message);
		}
		return {
			auditMember: (id: number) => {
				story.tell(`a visitor asks for an audit of member ${id}, whose job dies holding the member's row and logs and reports its defect`);
				return Effect.flatMap(members(), (api) => api.audit({ id }));
			},
			chargeMember: (id: number) => {
				story.tell(`a visitor charges member ${id}, whose job fails with the member's computed customerReference`);
				return Effect.flatMap(members(), (api) => api.charge({ id }));
			},
			complete: () => state.testing.runUntilIdle(),
			connectedProcesses: () =>
				Effect.map(
					SqlClient.SqlClient.use(
						(sql) => sql<{ name: string }>`
							select distinct application_name as name from pg_stat_activity
							where datname = current_database() and pid <> pg_backend_pid() and application_name !~ '^(pgboss:.*)?$' order by name
						`,
					),
					(rows) => rows.map(({ name }) => name),
				),
			exportedCardSpan: () =>
				Effect.gen(function* () {
					if (state.collector === undefined) {
						return yield* Effect.die("Give the worker a collector before reading its exported spans");
					}
					return spanAttribute(yield* state.collector.untilSpan("members.card"), "member");
				}),
			index: (title: string) => {
				story.tell(`a visitor submits ${title} to indexing over HTTP`);
				return Effect.flatMap(client(), (api) => api.index({ title }));
			},
			jobSchemas: () =>
				Effect.map(
					SqlClient.SqlClient.use((sql) => sql<{ name: string }>`select schemaname as name from pg_tables where tablename = 'job' order by name`),
					(rows) => rows.map(({ name }) => name),
				),
			joinMember: (name: string, address: string) => {
				story.tell(`a visitor adds the member ${name} living at ${address} over HTTP`);
				return Effect.flatMap(members(), (api) => api.join({ address, name }));
			},
			migrationListing: Effect.fnUntraced(function* (schema: string) {
				story.tell(`a deployment migrates an app with jobs whose module still lists pg-boss's tables in the schema ${schema}`);
				const { url } = yield* PostgresTestDatabase;
				const left = { migrations: { components: [pgBossSchema({ schema })], loader: Migrator.fromRecord({}) }, name: "left" };
				return yield* migrateApp({ database: {}, jobs: { runIn: "worker" }, modules: appModules([left]) }).pipe(
					Effect.as("migrated"),
					Effect.catchDefect((defect) => Effect.succeed(String(defect))),
					Effect.provide(ConfigProvider.layer(ConfigProvider.fromEnv({ env: { "DATABASE_URL": Redacted.value(url) } }))),
				);
			}),
			preview: (title: string) => Effect.flatMap(client(), (api) => api.preview({ title })),
			printCard: (id: number) => {
				story.tell(`a visitor asks for a card for member ${id}, whose job logs the member's row and stores the address it prints`);
				return Effect.flatMap(members(), (api) => api.printCard({ id }));
			},
			printedAddresses: () => Effect.flatMap(members(), (api) => api.printedAddresses()),
			publish: (title: string) => {
				story.tell(`a visitor submits ${title} to publishing over HTTP`);
				return Effect.flatMap(client(), (api) => api.publish({ title }));
			},
			published: () => Effect.flatMap(client(), (api) => api.published()),
			recordedWorkerDefect: (message: string) =>
				Effect.sync(() => workerLogs(message)[0]?.cause.reasons.find(Cause.isDieReason)?.defect ?? `no worker log ${message} holds a defect`),
			recordedWorkerFailures: (message: string) => Effect.sync(() => workerLogs(message).map(({ cause }) => Cause.squash(cause))),
			recordedWorkerLog: (message: string) => Effect.sync(() => workerLogs(message)[0]?.message[1] ?? `no worker log ${message}`),
			reportedWorkerDefect: () =>
				Effect.sync(() => state.reported.flatMap((cause) => cause.reasons.filter(Cause.isDieReason))[0]?.defect ?? "no defect was reported"),
			startMessages: (process: "web" | "worker") =>
				Effect.sync(() => state[`${process}Logs`].logs.map(({ level, message }) => `${level}: ${String(message)}`)),
		};
	},
});

export const replacedPublisher = moduleWorkers.trait("configured", "the application replaces the publisher once", (state) => {
	state.replaced = true;
});

export function jobsIn(schema: string) {
	return moduleWorkers.trait("configured", `the app keeps its jobs in the schema ${schema}`, (state) => {
		state.schema = schema;
	});
}

export const releasedWithoutCommit = moduleWorkers.trait("configured", "Railway runs a release that it did not build from a commit", (state) => {
	state.env.RAILWAY_REPLICA_ID = "replica-1";
});

export function sensitiveKeys(...keys: readonly string[]) {
	return moduleWorkers.trait("configured", `the app lists ${keys.join(", ")} in sensitiveKeys`, (state) => {
		state.sensitiveKeys = keys;
	});
}

export const collector = moduleWorkers.trait("configured", "the worker exports each span to a loopback OTLP collector as it ends", (state) =>
	Effect.gen(function* () {
		const receiver = yield* otlpReceiver();
		state.collector = {
			untilSpan: (name) => receiver.untilSpan((span) => span.name === name, { name: `${name} span reaches the collector` }),
		};
		Object.assign(state.env, { "OTEL_BSP_MAX_EXPORT_BATCH_SIZE": "1", "OTEL_EXPORTER_OTLP_ENDPOINT": receiver.url });
	}),
);
