import { Cause, Clock, Config, ConfigProvider, Duration, Effect, Layer, Option, Redacted } from "effect";
import { TestClock } from "effect/testing";
import * as TestConsole from "effect/testing/TestConsole";
import { decodeJobs } from "@shivaedev/jobs/server/decodeJobs.ts";
import { PgBossInspection } from "@shivaedev/jobs/server/inspection/service.ts";
import { JobsClientFactory } from "@shivaedev/jobs/server/JobsClientFactory.ts";
import { pgBossLayer } from "@shivaedev/jobs/server/service.ts";
import { inbox } from "@shivaedev/test-kits/email/adapters/inbox.ts";
import { emailLink } from "@shivaedev/test-kits/email/link.ts";
import { makePgBossTesting } from "@shivaedev/test-kits/jobs/testing.ts";
import { PostgresTestDatabase } from "@shivaedev/test-sql/server/database.ts";
import { withIsolatedDatabase } from "@shivaedev/test-sql/server/withIsolatedDatabase.ts";
import { logRecorder } from "@shivaedev/test-story/server/logRecorder.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { Mailer } from "#server/log-mailer/service.ts";
import { mailerLayer } from "#server/mailerLayer.ts";
import { Emails, postgres, testDatabase } from "#test/fixture.ts";

export const email = storyKit({
	around: withIsolatedDatabase,
	clock: "test",
	*create() {
		const clock = yield* TestClock.testClockWith(Effect.succeed);
		const database = yield* PostgresTestDatabase;
		const mail = yield* inbox();
		const producer = makePgBossTesting({ clock });
		const producerContext = yield* Layer.build(
			Layer.merge(Emails.producerLayer, PgBossInspection.layer).pipe(
				Layer.provide(pgBossLayer({ connectionString: database.url })),
				Layer.provide(Layer.succeed(JobsClientFactory, producer.clientFactory)),
			),
		);
		const logs = yield* logRecorder;
		const worker: { environment: Record<string, string>; mailer: "inbox" | "log" | "selected"; process: Layer.Layer<never> } = {
			environment: {},
			mailer: "inbox",
			process: Layer.empty,
		};
		return {
			database,
			...worker,
			id: "",
			logs,
			mail,
			producerContext,
			testing: makePgBossTesting({ clock }),
		};
	},
	inspect: (engine) => ({ logs: engine.logs.logs.map(({ message }) => message) }),
	layer: postgres,
	name: "transactional email over PostgreSQL and Resend HTTP",
	runIf: testDatabase,
	stages: ["provider"],
	verbs: (engine, story) => {
		// Traits set the mailer, the worker's configuration and its process environment on the engine, so the worker reads them only when it starts.
		const buildWorker = Effect.suspend(() =>
			Layer.build(
				Emails.workerLayer.pipe(
					Layer.provide({ inbox: engine.mail.mailerLayer, log: Mailer.layer, selected: mailerLayer() }[engine.mailer]),
					Layer.provide(pgBossLayer({ connectionString: engine.database.url })),
					Layer.provide(Layer.succeed(JobsClientFactory, engine.testing.clientFactory)),
					Layer.provide(engine.logs.layer),
					Layer.provide(ConfigProvider.layer(ConfigProvider.fromUnknown(engine.environment))),
				),
			).pipe(Effect.provide(engine.process)),
		);
		return {
			delivered: engine.mail.emails,
			enqueue: (kind: "Confirm" | "Reset", url: string) =>
				Effect.gen(function* () {
					story.tell(`enqueue alice's ${kind} email from the web process`);
					const id = yield* Emails.enqueue({ _tag: kind, url: Redacted.make(url) }).pipe(Effect.provideContext(engine.producerContext));
					engine.id = Option.getOrThrow(id);
					return engine.id;
				}),
			failedDiagnostics: () =>
				Effect.gen(function* () {
					const inspection = yield* PgBossInspection;
					return JSON.stringify(yield* Effect.flatMap(inspection.failedJobs(Emails.queue, { limit: 10 }), decodeJobs(Emails.queue)));
				}).pipe(Effect.provideContext(engine.producerContext)),
			failedOutputs: () =>
				Effect.gen(function* () {
					const { jobs } = yield* (yield* PgBossInspection).failedJobs(Emails.queue, { limit: 10 });
					return jobs.map(({ output }) => output);
				}).pipe(Effect.provideContext(engine.producerContext)),
			loggedFailures: () =>
				Effect.sync(() =>
					engine.logs.logs
						.filter(({ annotations }) => annotations["job.outcome"] === "failed")
						.map(({ cause }) => Cause.prettyErrors(cause).map(({ message }) => message)),
				),
			logs: () => Effect.sync(() => JSON.stringify(engine.logs.logs.map(({ cause, message }) => [message, Cause.pretty(cause)]))),
			nextEmail: () => engine.mail.nextEmail,
			nextLink: () => Effect.flatMap(engine.mail.nextEmail, emailLink),
			providerRequests: () =>
				Effect.sync(() =>
					engine.mail.endpoint.requests.map(({ headers, status }) => ({
						idempotencyKey: headers["idempotency-key"],
						status,
					})),
				),
			startWorker: () => {
				story.tell("start the email worker");
				return buildWorker;
			},
			storedRetryPlan: () =>
				Effect.gen(function* () {
					yield* engine.testing.runUntilIdle();
					const [job] = yield* engine.testing.jobs(Emails.queue, { id: engine.id });
					if (job?.state !== "retry") {
						return yield* Effect.die(new Error(`The email waits for no retry: ${job?.state ?? "no job"}`));
					}
					return {
						at: job.startAfter.toISOString(),
						retryCount: job.retryCount,
						secondsUntilRetry: (job.startAfter.getTime() - (yield* Clock.currentTimeMillis)) / 1000,
					};
				}),
			terminal: () => Effect.map(TestConsole.logLines, (lines) => lines.join("\n")),
			timePasses: (duration: Duration.Input) => {
				story.tell(`${Duration.format(Duration.fromInputUnsafe(duration))} pass for the worker`);
				return engine.testing.timePasses(duration);
			},
			untilIdle: () => engine.testing.runUntilIdle(),
			workerStartup: () => {
				story.tell("start the email worker and read how its startup ended");
				return buildWorker.pipe(
					Effect.as("started"),
					Effect.catchIf(
						(error) => error instanceof Config.ConfigError,
						(error) => Effect.succeed(`configuration failed: ${error.message}`),
					),
				);
			},
		};
	},
});
