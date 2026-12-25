import type { QueueHealth } from "#jobs/schemas.ts";

// Of a job that failed long ago only its copy is left, and it still waits for somebody.
export function failedJobs(health: Pick<typeof QueueHealth.Type, "deadLetteredCount" | "failedCount"> | undefined): number {
	return health === undefined ? 0 : health.failedCount + health.deadLetteredCount;
}
