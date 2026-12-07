import { Clock, Effect, Schedule } from "effect";
import type { PgBossClient } from "#server/adapters/client.ts";
import { type PgBossError, toPgBossError } from "#server/error.ts";
import type { WorkerJob } from "#server/job.ts";

export function settleBound(deadline: number): number {
	return deadline + 1000;
}

const claimPolls = Schedule.min([Schedule.exponential(25), Schedule.spaced(500)]);

export function waitForBatchExpiry(
	client: PgBossClient,
	name: string,
	jobs: readonly WorkerJob<unknown>[],
	deadline: number,
): Effect.Effect<void, PgBossError> {
	return Effect.gen(function* () {
		const findJobs = client.findJobs?.bind(client);
		if (findJobs === undefined) {
			return yield* Effect.fail(new TypeError("This pg-boss client does not support reading interrupted claims"));
		}
		// Aborting the signal precedes pg-boss's failure write; returning early would complete this claim.
		const poll = Effect.forEach(
			jobs,
			(job) =>
				Effect.tryPromise({ catch: (error) => error, try: () => findJobs(name, { id: job.id }) }).pipe(
					Effect.map(([current]) => current?.state !== "active" || current.retryCount !== job.retryCount),
					Effect.repeat({ schedule: claimPolls, until: (ended) => ended }),
				),
			{ discard: true },
		);
		return yield* poll.pipe(Effect.timeout(Math.max(0, settleBound(deadline) - (yield* Clock.currentTimeMillis))));
	}).pipe(Effect.mapError((error) => toPgBossError("settle", error, name)));
}
