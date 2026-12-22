import { Effect, Fiber, Logger, Scope } from "effect";
import { redactingLogger } from "@shivaedev/errors/adapters/redactingLogger.ts";
import type { PgBossClient } from "#server/adapters/client.ts";
import { jobEngine } from "#server/adapters/jobEngine.ts";
import { batchHandler } from "#server/batchHandler.ts";
import type { StopOptions } from "#server/clientOptions.ts";
import { deferrableAttempt } from "#server/deferrableAttempt.ts";
import { JobEngine } from "#server/engine.ts";
import { toPgBossError } from "#server/error.ts";
import type { WorkerJob } from "#server/job.ts";
import { traceJob } from "#server/tracing.ts";
import type { WorkerOptions } from "#server/WorkerOptions.ts";

export const registerWorker = Effect.fnUntraced(function* <R>(
	client: PgBossClient,
	name: string,
	options: WorkerOptions,
	run: (job: WorkerJob<unknown>, deadline: number) => Effect.Effect<unknown, unknown, R>,
	schema: string,
	stop?: StopOptions,
) {
	const scope = yield* Effect.scope;
	const execute = Effect.runPromiseWith(yield* Effect.context<R>());
	// Handlers and attempt logs run in fibers forked from a batch, so masking its loggers covers every job log line.
	const maskedLoggers = new Set([...(yield* Logger.CurrentLoggers)].map((logger) => redactingLogger(logger)));
	const workerScope = yield* Scope.fork(scope);
	const fibers = yield* Scope.fork(workerScope);
	const engine = jobEngine(client, schema);
	function runJob(job: WorkerJob<unknown>, deadline: number) {
		return traceJob(deferrableAttempt(run(job, deadline), job).pipe(Effect.provideService(JobEngine, engine)), job, name);
	}
	const handle = batchHandler(client, name, schema, runJob);
	const id = yield* Effect.tryPromise({
		catch: (error) => toPgBossError("register", error, name),
		try: () =>
			client.work(name, { ...options, burstWhenBatchFull: true, includeMetadata: true, notifyPollingIntervalSeconds: 2 }, (jobs) =>
				execute(handle(jobs).pipe(Effect.forkIn(fibers), Effect.flatMap(Fiber.join), Effect.provideService(Logger.CurrentLoggers, maskedLoggers))),
			),
	});
	const timeout = stop?.timeout ?? 30_000;
	yield* Scope.addFinalizer(
		workerScope,
		Effect.tryPromise({
			catch: (error) => toPgBossError("stop", error, name),
			try: () => client.offWork(name, { id, wait: true }),
		}).pipe(
			Effect.timeoutOrElse({
				duration: timeout,
				orElse: () => Effect.logWarning(`pg-boss worker drain timed out for queue ${name} after ${timeout}ms; interrupting in-flight work`),
			}),
			Effect.interruptible,
			Effect.catch(Effect.logError),
		),
	);
	return id;
});
