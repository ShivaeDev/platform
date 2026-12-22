import { Effect } from "effect";
import type { JobReadOptions } from "#server/adapters/client.ts";
import { findJobs } from "#server/inspection/adapters/findJobs.ts";

export const storedJobs = Effect.fn("PgBossInspection.storedJobs")(function* (queue: { readonly name: string }, options?: JobReadOptions) {
	return yield* findJobs("inspect", queue.name, options);
});
