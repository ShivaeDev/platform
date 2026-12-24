import type { QueueHealth } from "#jobs/schemas.ts";

// Of a job that failed long ago only its copy is left, and it still waits for somebody.
export function failedJobs({ deadLetteredCount, failedCount }: Pick<typeof QueueHealth.Type, "deadLetteredCount" | "failedCount">): number {
	return failedCount + deadLetteredCount;
}
