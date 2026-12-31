import { Effect, Fiber, Scope } from "effect";
import type { JobWithMetadata } from "pg-boss";
import { callPgBoss } from "#server/adapters/callPgBoss.ts";
import { attemptHandler } from "#server/attemptHandler.ts";
import { deferrableAttempt } from "#server/deferrableAttempt.ts";
import type { JobRegistration } from "#server/definition.ts";
import { maskingLogs } from "#server/maskingLogs.ts";
import type { PgBoss } from "#server/PgBoss.ts";
import { STOP_TIMEOUT } from "#server/stopTimeout.ts";
import { traceJob } from "#server/tracing.ts";

const POLLING = { batchSize: 1, burstWhenBatchFull: true, notifyPollingIntervalSeconds: 2 };

export const registerWorker = Effect.fnUntraced(function* <R>({ queue: { name, workerOptions }, run }: JobRegistration<R>) {
	const context = yield* Effect.context<PgBoss | R>();
	const execute = Effect.runPromiseWith(context);
	const scope = yield* Scope.fork(yield* Effect.scope);
	const fibers = yield* Scope.fork(scope);
	const handle = attemptHandler(name, (job) => traceJob(deferrableAttempt(run(job), job), job, name));
	function handleAll(jobs: readonly JobWithMetadata<unknown>[]) {
		return execute(Effect.forEach(jobs, handle).pipe(Effect.forkIn(fibers), Effect.flatMap(Fiber.join)));
	}
	const id = yield* callPgBoss("register", name, (client) =>
		client.work(name, { ...workerOptions, ...POLLING, includeMetadata: true, perJobResults: true }, handleAll),
	);
	yield* Scope.addFinalizer(
		scope,
		callPgBoss("stop", name, (client) => client.offWork(name, { id, wait: true })).pipe(
			Effect.timeoutOrElse({
				duration: STOP_TIMEOUT,
				orElse: () => Effect.logWarning(`pg-boss worker drain timed out for queue ${name} after ${STOP_TIMEOUT}ms; interrupting in-flight work`),
			}),
			Effect.interruptible,
			Effect.catch(Effect.logError),
			maskingLogs,
			Effect.provideContext(context),
		),
	);
});
