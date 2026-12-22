import { Effect, Layer, Redacted } from "effect";
import { HttpServer } from "effect/http";
import * as NetAddress from "effect/net/NetAddress";
import { JobsClientFactory } from "@shivaedev/jobs/server/JobsClientFactory.ts";
import { webHost } from "@shivaedev/server/webHost.ts";
import { workerHost } from "@shivaedev/server/workerHost.ts";
import { AUTH_TEST_SECRET } from "@shivaedev/test-kits/identity/adapters/betterAuth.ts";
import { makePgBossTesting } from "@shivaedev/test-kits/jobs/testing.ts";
import { PostgresTestDatabase } from "@shivaedev/test-sql/server/database.ts";
import { web } from "#server/web.ts";
import { environment, testApp } from "#test-support/testApp.ts";

export const startHost = Effect.fn("AppStory.startHost")(function* (options: { readonly replacements?: Layer.Layer<never> } = {}) {
	const database = yield* PostgresTestDatabase;
	const jobs = Layer.succeed(JobsClientFactory, makePgBossTesting().clientFactory);
	const host = webHost({ ...testApp, replacements: Layer.merge(jobs, options.replacements ?? Layer.empty) }, web).pipe(
		Layer.provide(environment({ "BETTER_AUTH_SECRET": AUTH_TEST_SECRET, "DATABASE_URL": Redacted.value(database.url), "PORT": "0" })),
	);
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
		workerHost({ ...testApp, replacements: Layer.succeed(JobsClientFactory, jobs.clientFactory) }).pipe(
			Layer.provide(environment({ ...env, "DATABASE_URL": Redacted.value(database.url) })),
		),
	);
	return { finishesJobs: () => jobs.runUntilIdle() };
});
