import { Effect } from "effect";
import type { JobPageOptions } from "#server/health.ts";
import { listJobs } from "#server/inspection/listJobs.ts";

export const deadLetteredJobs = Effect.fn("PgBossInspection.deadLetteredJobs")(function* (queue: { readonly name: string }, options: JobPageOptions) {
	const { jobs, next } = yield* listJobs("deadLetteredJobs", queue.name, options);
	return { jobs: jobs.map((job) => ({ ...job, sourceQueue: queue.name })), next };
});
