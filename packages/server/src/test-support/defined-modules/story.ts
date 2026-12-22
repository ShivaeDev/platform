import { ConfigProvider, Effect, Layer, Option, type Scope } from "effect";
import * as Base64 from "effect/encoding/Base64";
import { HttpServer } from "effect/http";
import * as NetAddress from "effect/net/NetAddress";
import { COLUMN_KEY_CONFIG, ColumnKeyError } from "@shivaedev/sql/ColumnKey.ts";
import { PostgresTestDatabase } from "@shivaedev/test-sql/server/database.ts";
import { withIsolatedDatabase } from "@shivaedev/test-sql/server/withIsolatedDatabase.ts";
import { answered } from "@shivaedev/test-story/server/answers.ts";
import { type LogRecorder, logRecorder } from "@shivaedev/test-story/server/logRecorder.ts";
import type { OtlpSpan } from "@shivaedev/test-story/server/otlpReceiver.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { appHost } from "#appDatabase.ts";
import { appModules } from "#appModules.ts";
import { type Construction, constructionVerbs, logDuringConstruction, makeConstruction } from "#test/defined-modules/constructionLogs.ts";
import { maskedDiagnosticsVerbs } from "#test/defined-modules/maskedDiagnostics.ts";
import { membersModule } from "#test/defined-modules/members.ts";
import { OwnedData, ownedDataModule } from "#test/defined-modules/ownedData.ts";
import { ProviderTokensModule, providerTokensModule } from "#test/defined-modules/providerTokens.ts";
import { readingsModule } from "#test/defined-modules/readings.ts";
import { rpcClient } from "#test/defined-modules/rpcClient.ts";
import { sessions } from "#test/defined-modules/sessions.ts";
import { postgres, testDatabase } from "#test/postgres.ts";
import { workerHost } from "#workerHost.ts";

interface State {
	collector?: { readonly untilSpan: (name: string) => Effect.Effect<OtlpSpan, unknown> };
	columnKey: string | undefined;
	readonly construction: Construction;
	readonly env: Record<string, string>;
	host: "app" | "application" | "worker";
	readonly logs: LogRecorder;
	sensitiveKeys: readonly string[];
	startup: string;
	url: string;
}

function columnKeyRefusal(defect: unknown) {
	return defect instanceof ColumnKeyError ? Effect.succeed(`dies with ${defect._tag}: ${defect.message}`) : Effect.die(defect);
}

export const definedModulesHost = storyKit({
	after: {
		configured: Effect.fnUntraced(function* (state: State) {
			const database = yield* PostgresTestDatabase;
			const modules = yield* appModules([membersModule, ownedDataModule, providerTokensModule, readingsModule]);
			const configured = Layer.mergeAll(
				state.logs.layer,
				ConfigProvider.layerAdd(
					ConfigProvider.fromUnknown({ ...state.env, ...(state.columnKey === undefined ? {} : { [COLUMN_KEY_CONFIG]: state.columnKey }) }),
					{ asPrimary: true },
				),
			);
			if (state.host === "worker") {
				const worker = workerHost({ postgresSettings: {}, ...modules, config: { databaseUrl: database.url }, services: modules.services });
				state.startup = yield* Layer.build(worker.pipe(Layer.provide(configured))).pipe(Effect.as("started"), Effect.catchDefect(columnKeyRefusal));
				return;
			}
			const config = { databaseUrl: database.url, port: 0 };
			// The application form, as the starter writes it: the application Effect builds the module services and hands the host the built context.
			function applicationHost() {
				const { group, handlers, requestServices } = modules;
				const built = Effect.map(Layer.build(modules.services), (context) => ({
					config,
					group,
					handlers,
					requestServices,
					services: Layer.succeedContext(context),
					sessions,
				}));
				const application = Effect.tap(built, () => logDuringConstruction(state.construction));
				const listed = { ...config, sensitiveKeys: state.sensitiveKeys };
				return appHost({ application, config: listed, migrations: modules.migrations, postgresSettings: {} });
			}
			const host =
				state.host === "application"
					? Layer.build(applicationHost().pipe(Layer.provide(configured)))
					: Layer.build(appHost({ postgresSettings: {}, ...modules, config, sessions }).pipe(Layer.provide(configured)));
			const started = yield* Effect.suspend(() => host).pipe(
				Effect.map(Option.some),
				Effect.catchDefect((defect) =>
					Effect.map(columnKeyRefusal(defect), (refusal) => {
						state.startup = refusal;
						return Option.none();
					}),
				),
				Effect.catchTag("SensitiveFieldConflict", (refusal) =>
					Effect.sync(() => {
						state.startup = refusal.message;
						return Option.none();
					}),
				),
			);
			if (Option.isNone(started)) {
				return;
			}
			const server = yield* HttpServer.HttpServer.pipe(Effect.provideContext(started.value));
			if (!NetAddress.isInetAddress(server.address)) {
				return yield* Effect.die("Expected TCP address");
			}
			state.startup = "started";
			state.url = `http://127.0.0.1:${server.address.port}/rpc`;
		}),
	},
	around: withIsolatedDatabase,
	clock: "test",
	// The provider tokens module's model has an encrypted field, so every host starts with a generated key unless a trait changes it.
	*create(): Effect.fn.Return<State, never, Scope.Scope> {
		return {
			columnKey: Base64.encode(globalThis.crypto.getRandomValues(new Uint8Array(32))),
			construction: makeConstruction(),
			env: {},
			host: "app",
			logs: yield* logRecorder,
			sensitiveKeys: [],
			startup: "not built",
			url: "",
		};
	},
	layer: postgres,
	name: "defined modules",
	runIf: testDatabase,
	stages: ["configured"],
	verbs: (state, story) => ({
		...constructionVerbs(state.construction, state.logs.logs, story),
		...maskedDiagnosticsVerbs(state, story),
		ownedModels: () => {
			story.tell("an operation served by the host reads the owned models its repositories reported");
			return answered(
				Effect.flatMap(rpcClient(OwnedData, state.url), (call) =>
					Effect.map(call("ownedData.owned", {}), (owned) => [...owned].sort((left, right) => (left.table < right.table ? -1 : 1))),
				),
			);
		},
		readProviderToken: (id: number) => {
			story.tell(`a visitor reads provider token ${id} back through providerTokens.reveal`);
			return answered(Effect.flatMap(rpcClient(ProviderTokensModule, state.url), (call) => call("providerTokens.reveal", { id })));
		},
		startup: () => Effect.sync(() => state.startup),
		storeProviderToken: (token: string) => {
			story.tell(`a visitor stores the provider token ${token} through providerTokens.store`);
			return answered(Effect.flatMap(rpcClient(ProviderTokensModule, state.url), (call) => call("providerTokens.store", { token })));
		},
	}),
});

export const withoutColumnKey = definedModulesHost.trait("configured", "COLUMN_ENCRYPTION_KEY is not set", (state) => {
	state.columnKey = undefined;
});

export const servedByWorkerHost = definedModulesHost.trait("configured", "the modules are served by workerHost in place of appHost", (state) => {
	state.host = "worker";
});
