import type { JobContext } from "#server/definition.ts";
import type { WorkerJob } from "#server/job.ts";

export function jobContext(job: WorkerJob<unknown>): JobContext {
	return {
		expireInSeconds: job.expireInSeconds,
		id: job.id,
		name: job.name,
		retryCount: job.retryCount,
		signal: job.signal,
	};
}
