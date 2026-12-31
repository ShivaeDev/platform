import { Effect, Option, type Scope } from "effect";
import { WorkerRelease } from "@shivaedev/sql/worker-release/service.ts";
import { callPgBoss } from "#server/adapters/callPgBoss.ts";
import { ensureQueues } from "#server/adapters/ensureQueues.ts";
import { retireJobs } from "#server/adapters/retireJobs.ts";
import { startWorkers } from "#server/adapters/startWorkers.ts";
import type { JobRegistration } from "#server/definition.ts";
import type { PgBoss } from "#server/PgBoss.ts";

const ready = Effect.logInfo("Worker ready to take jobs");

export const registerReleasedJobs = Effect.fnUntraced(function* <R>(jobs: readonly JobRegistration<R>[], retired: readonly string[]) {
	if (jobs.length === 0 && retired.length === 0) {
		return;
	}
	const start = retireJobs(jobs, retired).pipe(
		// The release that held the database until now may have retired one of these queues.
		Effect.andThen(ensureQueues(jobs)),
		Effect.andThen(startWorkers(jobs)),
	);
	const signal = yield* Effect.serviceOption(WorkerRelease);
	if (Option.isNone(signal)) {
		yield* start;
		return yield* ready;
	}
	const context = yield* Effect.context<PgBoss | R | Scope.Scope>();
	let working = false;
	let paused = false;
	yield* signal.value.register((active) =>
		Effect.gen(function* () {
			if (active) {
				yield* start;
				working = true;
				yield* paused ? Effect.logInfo("Workers resumed for database release") : ready;
			} else if (working) {
				yield* callPgBoss("register", undefined, (client) => Promise.all(jobs.map(({ queue }) => client.offWork(queue.name))));
				working = false;
				paused = true;
				yield* Effect.logInfo("Workers paused: another release owns the database, or the database is away");
			}
		}).pipe(Effect.provide(context)),
	);
});
