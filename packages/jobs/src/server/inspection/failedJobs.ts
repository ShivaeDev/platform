import { Effect } from "effect";
import type { JobPageOptions } from "#server/health.ts";
import { listJobs } from "#server/inspection/listJobs.ts";

export const failedJobs = Effect.fn("PgBossInspection.failedJobs")(function* (queue: { readonly name: string }, options: JobPageOptions) {
	const { jobs, next } = yield* listJobs("failedJobs", queue.name, options);
	return { jobs: jobs.map(({ sourceId: _id, sourceOutput: _output, ...job }) => job), next };
});
