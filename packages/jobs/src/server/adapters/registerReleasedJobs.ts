import { Effect, Option, Scope } from "effect";
import { WorkerRelease } from "@shivaedev/sql/worker-release/service.ts";
import type { PgBossClient } from "#server/adapters/client.ts";
import { retireJobs } from "#server/adapters/retireJobs.ts";
import { startWorkers } from "#server/adapters/startWorkers.ts";
import type { JobRegistration } from "#server/definition.ts";
import { ensureQueues } from "#server/ensureQueues.ts";
import { toPgBossError } from "#server/error.ts";
import type { PgBoss } from "#server/PgBoss.ts";

const ready = Effect.logInfo("Worker ready to take jobs");

export const registerReleasedJobs = Effect.fnUntraced(function* <R>(
	client: PgBossClient,
	jobs: readonly JobRegistration<R>[],
	schema: string,
	retired: readonly string[],
) {
	if (jobs.length === 0 && retired.length === 0) {
		return;
	}
	const context = yield* Effect.context<R | PgBoss>();
	const signal = yield* Effect.serviceOption(WorkerRelease);
	const start = retireJobs(client, jobs, retired).pipe(
		// The release that held the database until now may have retired one of these queues.
		Effect.andThen(ensureQueues(client, jobs)),
		Effect.andThen(startWorkers(client, jobs, schema)),
		Effect.provideService(Scope.Scope, yield* Effect.scope),
	);
	if (Option.isNone(signal)) {
		yield* start;
		return yield* ready;
	}
	let working = false;
	let paused = false;
	yield* signal.value.register((active) =>
		Effect.gen(function* () {
			if (active) {
				yield* start;
				working = true;
				yield* paused ? Effect.logInfo("Workers resumed for database release") : ready;
			} else if (working) {
				yield* Effect.tryPromise({
					catch: (error) => toPgBossError("register", error),
					try: () => Promise.all(jobs.map(({ queue }) => client.offWork(queue.name))),
				});
				working = false;
				paused = true;
				yield* Effect.logInfo("Workers paused: another release owns the database, or the database is away");
			}
		}).pipe(Effect.provide(context)),
	);
});
