import { ConfigProvider, Effect, Layer } from "effect";
import { JobsClientFactory } from "@shivaedev/jobs/server/JobsClientFactory.ts";
import { makePgBossTesting } from "@shivaedev/test-kits/jobs/testing.ts";
import { PostgresTestDatabase } from "@shivaedev/test-sql/server/database.ts";
import { applicationWorker } from "#server/applicationWorker.ts";
import { testPoolSizes } from "#test-support/host.ts";

export const startWorker = Effect.fn("AppStory.startWorker")(function* (env: Readonly<Record<string, string>> = {}) {
	const database = yield* PostgresTestDatabase;
	const jobs = makePgBossTesting();
	yield* Layer.build(
		applicationWorker({
			databaseUrl: database.url,
			poolSizes: testPoolSizes,
			replacements: Layer.succeed(JobsClientFactory, jobs.clientFactory),
		}).pipe(Layer.provide(ConfigProvider.layer(ConfigProvider.fromEnv({ env })))),
	);
	return { finishesJobs: () => jobs.runUntilIdle() };
});
