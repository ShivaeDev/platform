import { Effect, Redacted } from "effect";
import { disconnectProxy } from "@shivaedev/test-sql/server/disconnectProxy.ts";
import { withIsolatedDatabase } from "@shivaedev/test-sql/server/withIsolatedDatabase.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { postgres } from "#test/postgres.ts";
import { settingsEngine } from "#test/postgres-settings/engine.ts";
import { settingWarnings } from "#test/postgres-settings/warnings.ts";

export const postgresSettings = storyKit({
	around: withIsolatedDatabase,
	create: settingsEngine,
	inspect: (engine) => ({ env: engine.state.env, settings: engine.state.settings, warnings: settingWarnings(engine.recorder.logs) }),
	layer: postgres,
	name: "PostgreSQL settings on app start",
	stages: ["configured", "connected"],
	verbs: (engine, story) => ({
		liveSetting: (name: string) => Effect.map(engine.read(name), (rows) => rows[0]),
		recordedSettingWarnings: () => Effect.sync(() => settingWarnings(engine.recorder.logs)),
		start: () => {
			story.tell("the app builds its database and runs its startup migrations");
			return engine.start();
		},
	}),
});

// PostgreSQL rejects the value inside ALTER SYSTEM, so a story that reaches the applier changes no cluster setting.
export const refusedSetting = postgresSettings.trait(
	"configured",
	"the app declares log_min_duration_sample = -5, below the minimum PostgreSQL accepts",
	(engine) => {
		engine.state.settings = { "log_min_duration_sample": "-5" };
	},
);

export const railwayReplica = postgresSettings.trait("configured", "Railway supplies RAILWAY_REPLICA_ID to the deployed replica", (engine) => {
	engine.state.env = { ...engine.state.env, "RAILWAY_REPLICA_ID": "replica-1" };
});

export const forwardedPort = postgresSettings.trait(
	"connected",
	"the app reaches PostgreSQL through a forwarded loopback port other than 55432",
	function* (engine) {
		const proxy = yield* disconnectProxy(Redacted.value(engine.state.databaseUrl));
		engine.state.databaseUrl = Redacted.make(proxy.url);
	},
);

export const developmentPort = postgresSettings.trait("connected", "the app reaches PostgreSQL directly on port 55432", (engine) => {
	const port = new URL(Redacted.value(engine.state.databaseUrl)).port;
	return port === "55432"
		? Effect.void
		: Effect.die(`The test database listens on port ${port}.\nhelp: Point PLATFORM_SQL_TEST_DATABASE_URL at the development server on port 55432.`);
});
