import { Effect } from "effect";
import type { FindJobsOptions } from "pg-boss";
import { findJobs } from "#server/inspection/adapters/findJobs.ts";

export const storedJobs = Effect.fn("PgBossInspection.storedJobs")(function* (queue: { readonly name: string }, options?: FindJobsOptions) {
	return yield* findJobs("inspect", queue.name, options);
});
