import { Config, ConfigProvider, DateTime, Effect, Layer } from "effect";
import { ProcessConfigProvider } from "@shivaedev/environment/deployment.ts";
import { authTestDatabase } from "@shivaedev/identity/server/better-auth/testDatabase.ts";
import { JobsClientFactory } from "@shivaedev/jobs/server/JobsClientFactory.ts";
import { mintUser } from "@shivaedev/test-kits/identity/adapters/betterAuth.ts";
import { makePgBossTesting } from "@shivaedev/test-kits/jobs/testing.ts";
import { PostgresTestDatabase } from "@shivaedev/test-sql/server/database.ts";
import { withIsolatedDatabase } from "@shivaedev/test-sql/server/withIsolatedDatabase.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { AppAuth } from "#server/AppAuth.ts";
import { applicationWorker } from "#server/applicationWorker.ts";
import { SweepExpiredSessions } from "#server/foundationWorker.ts";
import { testPoolSizes } from "#test-support/poolSizes.ts";
import { postgres, testDatabase } from "#test-support/postgres.ts";

export const worker = storyKit({
	around: withIsolatedDatabase,
	clock: Effect.runSync(DateTime.now),
	*create() {
		const database = yield* PostgresTestDatabase;
		const env: Record<string, string> = {};
		const processEnvironment: Record<string, string> = { "NODE_ENV": "test" };
		return { database, env, processEnvironment, storage: yield* authTestDatabase, testing: makePgBossTesting() };
	},
	inspect: () => ({}),
	layer: postgres,
	name: "foundation worker",
	runIf: testDatabase,
	stages: ["configuration", "sessions"],
	verbs: (engine, story) => ({
		schedules: () => engine.testing.schedules(),
		sessionSweepRuns: Effect.fn("WorkerStory.sessionSweepRuns")(function* () {
			story.tell("the worker's registered session sweep runs");
			yield* engine.testing.trigger(SweepExpiredSessions);
			yield* engine.testing.waitForIdle;
		}),
		storedSessions: Effect.fn("WorkerStory.storedSessions")(function* () {
			const sessions = yield* engine.storage.sessions;
			return sessions.map(({ email }) => email);
		}),
		workerStarts: Effect.fn("WorkerStory.workerStarts")(function* () {
			story.tell("the application's worker starts without an auth host");
			return yield* Layer.build(
				applicationWorker({
					databaseUrl: engine.database.url,
					poolSizes: testPoolSizes,
					replacements: Layer.succeed(JobsClientFactory, engine.testing.clientFactory),
				}).pipe(
					Layer.provide(ConfigProvider.layer(ConfigProvider.fromEnv({ env: engine.env }))),
					Layer.provide(Layer.succeed(ProcessConfigProvider, ConfigProvider.fromUnknown(engine.processEnvironment))),
				),
			).pipe(
				Effect.as("ready"),
				Effect.catchIf(
					(error) => error instanceof Config.ConfigError,
					(error) => Effect.succeed(`configuration failed: ${error.message}`),
				),
			);
		}),
	}),
});

export function productionWithout(variable: "EMAIL_FROM" | "RESEND_API_KEY") {
	return worker.trait("configuration", `production has no ${variable}`, (engine) => {
		const production = {
			"EMAIL_FROM": "Accounts <accounts@app.test>",
			"PUBLIC_URL": "https://app.test",
			"RESEND_API_KEY": "re_story",
		};
		engine.processEnvironment = { "NODE_ENV": "production" };
		engine.env = Object.fromEntries(Object.entries(production).filter(([name]) => name !== variable));
	});
}

export const expiredSession = worker.trait("sessions", "alice's session has expired and bob's is live", function* (engine) {
	const { user } = yield* mintUser(AppAuth, { origin: "http://localhost:3000" }, "alice");
	yield* mintUser(AppAuth, { origin: "http://localhost:3000" }, "bob");
	yield* engine.storage.expireSessions(user.id);
});
