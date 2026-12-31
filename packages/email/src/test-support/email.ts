import { Cause, Clock, Config, ConfigProvider, Duration, Effect, Layer, Option, Redacted } from "effect";
import { TestClock } from "effect/testing";
import * as TestConsole from "effect/testing/TestConsole";
import { decodeJobs } from "@shivaedev/jobs/server/decodeJobs.ts";
import { PgBossInspection } from "@shivaedev/jobs/server/inspection/service.ts";
import { JobsClientFactory } from "@shivaedev/jobs/server/JobsClientFactory.ts";
import { queueLayer } from "@shivaedev/jobs/server/queueLayer.ts";
import { pgBossLayer } from "@shivaedev/jobs/server/service.ts";
import { workerLayer } from "@shivaedev/jobs/server/workerLayer.ts";
import { inbox } from "@shivaedev/test-kits/email/adapters/inbox.ts";
import { emailLink } from "@shivaedev/test-kits/email/link.ts";
import { makePgBossTesting } from "@shivaedev/test-kits/jobs/testing.ts";
import { PostgresTestDatabase } from "@shivaedev/test-sql/server/database.ts";
import { withIsolatedDatabase } from "@shivaedev/test-sql/server/withIsolatedDatabase.ts";
import { answered } from "@shivaedev/test-story/server/answers.ts";
import { logRecorder } from "@shivaedev/test-story/server/logRecorder.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { mailerLayer } from "#server/mailerLayer.ts";
import { Emails, look, postgres, testDatabase } from "#test/fixture.ts";

function startup<A, E, R>(build: Effect.Effect<A, E, R>) {
	return build.pipe(
		Effect.as("started"),
		Effect.catchIf(
			(error) => error instanceof Config.ConfigError,
			(error) => Effect.succeed(`configuration failed: ${error.message}`),
		),
	);
}

export const email = storyKit({
	around: withIsolatedDatabase,
	clock: "test",
	*create() {
		const clock = yield* TestClock.testClockWith(Effect.succeed);
		const database = yield* PostgresTestDatabase;
		const mail = yield* inbox();
		const producer = makePgBossTesting({ clock });
		const producerContext = yield* Layer.build(
			Layer.merge(queueLayer(Emails.registration.jobs), PgBossInspection.layer).pipe(
				Layer.provide(pgBossLayer({ connectionString: database.url })),
				Layer.provide(Layer.succeed(JobsClientFactory, producer.clientFactory)),
			),
		);
		const logs = yield* logRecorder;
		const worker: { environment: Record<string, string>; mailer: "inbox" | "selected"; process: Layer.Layer<never> } = {
			environment: { "EMAIL_FROM": "App <app@example.test>", "PUBLIC_URL": "https://app.test" },
			mailer: "inbox",
			process: Layer.empty,
		};
		return {
			database,
			...worker,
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
	stages: ["mailer"],
	verbs: (engine, story) => {
		// Traits set the mailer, the worker's configuration and its process environment on the engine, so the worker reads them only when it starts.
		const buildWorker = Effect.suspend(() =>
			Layer.build(
				workerLayer(Emails.registration.jobs).pipe(
					Layer.provide(queueLayer(Emails.registration.jobs)),
					Layer.provide(engine.mailer === "inbox" ? engine.mail.mailerLayer : mailerLayer(look)),
					Layer.provide(pgBossLayer({ connectionString: engine.database.url })),
					Layer.provide(Layer.succeed(JobsClientFactory, engine.testing.clientFactory)),
					Layer.provide(engine.logs.layer),
					Layer.provide(ConfigProvider.layer(ConfigProvider.fromUnknown(engine.environment))),
				),
			).pipe(Effect.provide(engine.process)),
		);
		return {
			delivered: engine.mail.emails,
			enqueue: (kind: "Confirm" | "Reset", path: string) =>
				Effect.gen(function* () {
					story.tell(`enqueue alice's ${kind} email from the web process`);
					const id = yield* Emails.enqueue({ _tag: kind, path: Redacted.make(path) }).pipe(Effect.provideContext(engine.producerContext));
					return Option.getOrThrow(id);
				}),
			failedDiagnostics: () =>
				Effect.gen(function* () {
					const inspection = yield* PgBossInspection;
					return JSON.stringify(yield* Effect.flatMap(inspection.failedJobs(Emails.queue, { limit: 10 }), decodeJobs(Emails.queue)));
				}).pipe(Effect.provideContext(engine.producerContext)),
			failedOutputs: () =>
				Effect.gen(function* () {
					const { jobs } = yield* (yield* PgBossInspection).failedJobs(Emails.queue, { limit: 10 });
					return Object.fromEntries(jobs.map(({ id, output }) => [id, output]));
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
			resendAnswers: (status: number, name: string, { retryAfter, times = 1 }: { readonly retryAfter?: string; readonly times?: number } = {}) => {
				story.tell(`Resend will answer ${status} ${name} and quote the recipient and the link${times === 1 ? "" : `, ${times} times`}`);
				const reply = {
					body: { message: "alice@example.test https://app.test/confirm?token=secret-link", name, statusCode: status },
					headers: retryAfter === undefined ? {} : { "retry-after": retryAfter },
					status,
				};
				return Effect.forEach(Array.from({ length: times }), () => engine.mail.endpoint.scriptFault("send", { kind: "status", reply }), {
					discard: true,
				});
			},
			resendDropsTheConnection: () => {
				story.tell("the next connection to Resend drops");
				return engine.mail.endpoint.scriptFault("send", { kind: "drop" });
			},
			resendStatuses: (id: string) =>
				Effect.sync(() => engine.mail.endpoint.requests.filter(({ headers }) => headers["idempotency-key"] === id).map(({ status }) => status)),
			startMailerWithout: (setting: "EMAIL_FROM" | "PUBLIC_URL") => {
				story.tell(`start the mailer without ${setting}`);
				const complete = { ...engine.environment, "RESEND_API_KEY": "re_story" };
				const environment = Object.fromEntries(Object.entries(complete).filter(([name]) => name !== setting));
				return startup(
					Layer.build(mailerLayer(look).pipe(Layer.provide(ConfigProvider.layer(ConfigProvider.fromUnknown(environment))))).pipe(
						Effect.provide(engine.process),
					),
				);
			},
			startWorker: () => {
				story.tell("start the email worker");
				return startup(buildWorker);
			},
			storedRetryPlan: (id: string) =>
				Effect.gen(function* () {
					yield* answered(engine.testing.runUntilIdle());
					const [job] = yield* engine.testing.jobs(Emails.queue, { id });
					if (job?.state !== "retry") {
						return yield* Effect.die(new Error(`The email waits for no retry: ${job?.state ?? "no job"}`));
					}
					return {
						at: job.startAfter.toISOString(),
						retryCount: job.retryCount,
						secondsUntilRetry: Math.round((job.startAfter.getTime() - (yield* Clock.currentTimeMillis)) / 1000),
					};
				}),
			terminal: () => Effect.map(TestConsole.logLines, (lines) => lines.join("\n")),
			timePasses: (duration: Duration.Input) => {
				story.tell(`${Duration.format(Duration.fromInputUnsafe(duration))} pass for the worker`);
				return engine.testing.timePasses(duration);
			},
			untilIdle: () => engine.testing.runUntilIdle(),
		};
	},
});
