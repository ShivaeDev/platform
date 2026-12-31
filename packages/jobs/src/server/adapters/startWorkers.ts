import { Effect, Scope } from "effect";
import type { PgBossClient } from "#server/adapters/client.ts";
import { registerWorker } from "#server/adapters/registerWorker.ts";
import type { JobRegistration, ScheduledWorker } from "#server/definition.ts";
import { toPgBossError } from "#server/error.ts";
import { runQueueWorker } from "#server/runQueueWorker.ts";

const startSchedule = Effect.fnUntraced(function* <R>(client: PgBossClient, { effect, queue }: ScheduledWorker<R>, schema: string) {
	yield* registerWorker(client, queue.name, queue.workerOptions, () => effect, schema);
	yield* Effect.tryPromise({
		catch: (error) => toPgBossError("register", error, queue.name),
		try: () => client.schedule(queue.name, queue.cron, null, { ...queue.scheduleOptions, missed: "once" }),
	});
});

export const startWorkers = Effect.fnUntraced(function* <R>(client: PgBossClient, jobs: readonly JobRegistration<R>[], schema: string) {
	const scope = yield* Scope.fork(yield* Effect.scope, "parallel");
	for (const job of jobs) {
		yield* (
			job._tag === "QueueWorker"
				? registerWorker(client, job.queue.name, job.queue.workerOptions, (stored) => runQueueWorker(job, stored), schema)
				: startSchedule(client, job, schema)
		).pipe(Effect.provideService(Scope.Scope, scope));
	}
});
