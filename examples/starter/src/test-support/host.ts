import { ConfigProvider, Effect, Layer, Redacted } from "effect";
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

export function startHost(replacements: Layer.Layer<never> = Layer.empty) {
	return startedHost(webHost({ ...testApp, replacements }, web), { auth: AppAuth });
}

export type RunningHost = Effect.Success<ReturnType<typeof startHost>>;

const mailing = { "EMAIL_FROM": "Accounts <accounts@app.test>", "RESEND_API_KEY": "re_story" };

// Only a production worker sends its emails instead of logging them. A story that reads them starts `inbox()` first.
export const startWorker = Effect.fn("AppStory.startWorker")(
	function* () {
		const database = yield* PostgresTestDatabase;
		const jobs = makePgBossTesting();
		yield* Layer.build(
			workerHost({ ...testApp, replacements: Layer.succeed(JobsClientFactory, jobs.clientFactory) }).pipe(
				Layer.provide(environment({ ...mailing, "DATABASE_URL": Redacted.value(database.url) })),
			),
		);
		return {
			// A crashed job would otherwise look like a job that nobody enqueued.
			finishesJobs: Effect.fn("AppStory.finishesJobs")(function* () {
				const crashed = yield* jobs.runUntilIdle();
				if (crashed.length > 0) {
					return yield* Effect.die(new Error(crashed.map(({ failure, queue }) => `A job in ${queue} failed: ${failure}`).join("\n")));
				}
			}),
		};
	},
	Effect.provideService(ProcessConfigProvider, ConfigProvider.fromUnknown({ "NODE_ENV": "production" })),
);
