import { Effect, Fiber, Scope } from "effect";
import type { PgBossClient } from "#server/adapters/client.ts";
import { attemptHandler } from "#server/attemptHandler.ts";
import { deferrableAttempt } from "#server/deferrableAttempt.ts";
import { toPgBossError } from "#server/error.ts";
import type { WorkerJob } from "#server/job.ts";
import { maskingLogs } from "#server/maskingLogs.ts";
import { PgBoss } from "#server/PgBoss.ts";
import { STOP_TIMEOUT } from "#server/stopTimeout.ts";
import { traceJob } from "#server/tracing.ts";
import type { WorkerOptions } from "#server/WorkerOptions.ts";

export const registerWorker = Effect.fnUntraced(function* <R>(
	client: PgBossClient,
	name: string,
	options: WorkerOptions,
	run: (job: WorkerJob<unknown>) => Effect.Effect<unknown, unknown, R>,
	schema: string,
) {
	const scope = yield* Effect.scope;
	const execute = Effect.runPromiseWith(yield* Effect.context<R>());
	const workerScope = yield* Scope.fork(scope);
	const fibers = yield* Scope.fork(workerScope);
	function runJob(job: WorkerJob<unknown>) {
		return traceJob(deferrableAttempt(run(job), job).pipe(Effect.provideService(PgBoss, { client, schema })), job, name);
	}
	const handle = attemptHandler(client, name, schema, runJob);
	const id = yield* Effect.tryPromise({
		catch: (error) => toPgBossError("register", error, name),
		try: () =>
			client.work(name, { ...options, batchSize: 1, burstWhenBatchFull: true, includeMetadata: true, notifyPollingIntervalSeconds: 2 }, (jobs) =>
				execute(Effect.forEach(jobs, handle, { discard: true }).pipe(Effect.forkIn(fibers), Effect.flatMap(Fiber.join))),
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
			maskingLogs,
		),
	);
	return id;
});
