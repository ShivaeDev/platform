import { Effect, Redacted } from "effect";
import { disconnectProxy } from "@shivaedev/test-sql/server/disconnectProxy.ts";
import { withIsolatedDatabase } from "@shivaedev/test-sql/server/withIsolatedDatabase.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { postgres } from "#test/postgres.ts";
import { settingsEngine } from "#test/postgres-settings/engine.ts";
import { settingWarnings } from "#test/postgres-settings/warnings.ts";

const DEVELOPMENT_PORT = "55432";

export const postgresSettings = storyKit({
	around: withIsolatedDatabase,
	create: settingsEngine,
	inspect: (engine) => ({ env: engine.state.env, warnings: settingWarnings(engine.recorder.logs) }),
	layer: postgres,
	name: "PostgreSQL settings on app start",
	stages: ["configured"],
	verbs: (engine, story) => ({
		liveSetting: (name: string) => Effect.map(engine.read(name), (rows) => rows[0]?.setting),
		refusals: () => Effect.sync(() => settingWarnings(engine.recorder.logs)),
		starts: (place: "on Railway" | "elsewhere", server: "the development server" | "another server") => {
			story.tell(`the app starts ${place} against ${server}`);
			return Effect.gen(function* () {
				engine.state.env = place === "on Railway" ? { "RAILWAY_REPLICA_ID": "replica-1" } : {};
				const { url } = engine.state;
				if (new URL(Redacted.value(url)).port !== DEVELOPMENT_PORT) {
					return yield* Effect.die(`The test database must listen on port ${DEVELOPMENT_PORT}, the port the app takes for the development server.`);
				}
				const reached = server === "another server" ? Redacted.make((yield* disconnectProxy(Redacted.value(url))).url) : url;
				yield* engine.start(reached);
				return "started";
			});
		},
	}),
});

// PostgreSQL rejects the value inside ALTER SYSTEM, so a story that reaches it changes nothing in the cluster.
export const refusedSetting = postgresSettings.trait(
	"configured",
	"the app declares log_min_duration_sample = -5, which PostgreSQL refuses",
	(engine) => {
		engine.state.settings = { "log_min_duration_sample": "-5" };
	},
);
