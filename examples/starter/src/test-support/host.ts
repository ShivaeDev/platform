import { ConfigProvider, Effect, Layer, Redacted } from "effect";
import { TestClock } from "effect/testing";
import { ProcessConfigProvider } from "@shivaedev/environment/deployment.ts";
import { JobsClientFactory } from "@shivaedev/jobs/server/JobsClientFactory.ts";
import { webHost } from "@shivaedev/server/webHost.ts";
import { workerHost } from "@shivaedev/server/workerHost.ts";
import { startedHost } from "@shivaedev/test-kits/host/started.ts";
import { makePgBossTesting } from "@shivaedev/test-kits/jobs/testing.ts";
import { PostgresTestDatabase } from "@shivaedev/test-sql/server/database.ts";
import { AppAuth } from "#server/AppAuth.ts";
import { web } from "#server/web.ts";
import { environment, testApp } from "#test-support/app.ts";

export function startHost(replacements: Layer.Layer<never> = Layer.empty, env: Readonly<Record<string, string>> = {}) {
	return startedHost(webHost({ ...testApp, replacements }, web), { auth: AppAuth, env });
}

export type RunningHost = Effect.Success<ReturnType<typeof startHost>>;

const mailing = { "EMAIL_FROM": "Accounts <accounts@app.test>", "PUBLIC_URL": "https://app.test", "RESEND_API_KEY": "re_story" };

// Only a production worker sends its emails instead of logging them. A story that reads them starts `inbox()` first.
export const startWorker = Effect.fn("AppStory.startWorker")(function* (replacements: Layer.Layer<never> = Layer.empty) {
	const database = yield* PostgresTestDatabase;
	const jobs = makePgBossTesting({ clock: yield* TestClock.testClockWith(Effect.succeed) });
	yield* Layer.build(
		workerHost({ ...testApp, replacements: Layer.merge(replacements, Layer.succeed(JobsClientFactory, jobs.clientFactory)) }).pipe(
			Layer.provide(environment({ ...mailing, "DATABASE_URL": Redacted.value(database.url) })),
		),
	).pipe(Effect.provideService(ProcessConfigProvider, ConfigProvider.fromUnknown({ "NODE_ENV": "production" })));
	return {
		finishesJobs: () => jobs.runUntilIdle(),
		timePasses: jobs.timePasses,
		trigger: jobs.trigger,
	};
});
