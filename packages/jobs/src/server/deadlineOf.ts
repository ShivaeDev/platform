import type { WorkerJob } from "#server/job.ts";

export function deadlineOf(job: WorkerJob<unknown>): number {
	return job.startedOn.getTime() + job.expireInSeconds * 1000;
}
