import { ConfigProvider, Effect, Layer } from "effect";
import { HttpServer } from "effect/http";
import * as NetAddress from "effect/net/NetAddress";
import { JobsClientFactory } from "@shivaedev/jobs/server/JobsClientFactory.ts";
import { AUTH_TEST_SECRET } from "@shivaedev/test-kits/identity/adapters/betterAuth.ts";
import { makePgBossTesting } from "@shivaedev/test-kits/jobs/testing.ts";
import { PostgresTestDatabase } from "@shivaedev/test-sql/server/database.ts";
import { applicationHost } from "#server/applicationHost.ts";
import { applicationWorker } from "#server/applicationWorker.ts";
import type { PoolSizes } from "#server/PoolSizes.ts";

export const testPoolSizes = { jobs: 1, sql: 3 } satisfies PoolSizes;

export const startHost = Effect.fn("AppStory.startHost")(function* (options: { readonly replacements?: Layer.Layer<never> } = {}) {
	const database = yield* PostgresTestDatabase;
	const host = applicationHost({
		databaseUrl: database.url,
		poolSizes: testPoolSizes,
		port: 0,
		replacements: Layer.merge(Layer.succeed(JobsClientFactory, makePgBossTesting().clientFactory), options.replacements ?? Layer.empty),
	}).pipe(Layer.provide(ConfigProvider.layer(ConfigProvider.fromEnv({ env: { "BETTER_AUTH_SECRET": AUTH_TEST_SECRET } }))));
	const { address } = yield* HttpServer.HttpServer.pipe(Effect.provideContext(yield* Layer.build(host)));
	if (!NetAddress.isInetAddress(address)) {
		return yield* Effect.die("Expected a TCP server");
	}
	const baseUrl = `http://127.0.0.1:${address.port}`;
	return { baseUrl, origin: baseUrl };
});

export type RunningHost = Effect.Success<ReturnType<typeof startHost>>;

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
