import { Effect, Fiber, Logger, Scope } from "effect";
import { redactingLogger } from "@shivaedev/errors/adapters/redactingLogger.ts";
import type { PgBossClient } from "#server/adapters/client.ts";
import { batchHandler } from "#server/batchHandler.ts";
import { deferrableAttempt } from "#server/deferrableAttempt.ts";
import { toPgBossError } from "#server/error.ts";
import type { WorkerJob } from "#server/job.ts";
import { PgBoss } from "#server/PgBoss.ts";
import { STOP_TIMEOUT } from "#server/stopTimeout.ts";
import { traceJob } from "#server/tracing.ts";
import type { WorkerOptions } from "#server/WorkerOptions.ts";

export const registerWorker = Effect.fnUntraced(function* <R>(
	client: PgBossClient,
	name: string,
	options: WorkerOptions,
	run: (job: WorkerJob<unknown>, deadline: number) => Effect.Effect<unknown, unknown, R>,
	schema: string,
) {
	const scope = yield* Effect.scope;
	const execute = Effect.runPromiseWith(yield* Effect.context<R>());
	// Handlers and attempt logs run in fibers forked from a batch, so masking its loggers covers every job log line.
	const maskedLoggers = new Set([...(yield* Logger.CurrentLoggers)].map((logger) => redactingLogger(logger)));
	const workerScope = yield* Scope.fork(scope);
	const fibers = yield* Scope.fork(workerScope);
	function runJob(job: WorkerJob<unknown>, deadline: number) {
		return traceJob(deferrableAttempt(run(job, deadline), job).pipe(Effect.provideService(PgBoss, { client, schema })), job, name);
	}
	const handle = batchHandler(client, name, schema, runJob);
	const id = yield* Effect.tryPromise({
		catch: (error) => toPgBossError("register", error, name),
		try: () =>
			client.work(name, { ...options, burstWhenBatchFull: true, includeMetadata: true, notifyPollingIntervalSeconds: 2 }, (jobs) =>
				execute(handle(jobs).pipe(Effect.forkIn(fibers), Effect.flatMap(Fiber.join), Effect.provideService(Logger.CurrentLoggers, maskedLoggers))),
			),
	});
	yield* Scope.addFinalizer(
		workerScope,
		Effect.tryPromise({
			catch: (error) => toPgBossError("stop", error, name),
			try: () => client.offWork(name, { id, wait: true }),
		}).pipe(
			Effect.timeoutOrElse({
				duration: STOP_TIMEOUT,
				orElse: () => Effect.logWarning(`pg-boss worker drain timed out for queue ${name} after ${STOP_TIMEOUT}ms; interrupting in-flight work`),
			}),
			Effect.interruptible,
			Effect.catch(Effect.logError),
		),
	);
	return id;
});
