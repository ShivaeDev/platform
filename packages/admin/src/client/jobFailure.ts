import type { JobFailure } from "@shivaedev/jobs/JobFailure.ts";
import type { AdminJob } from "#client/AdminJob.ts";

export function failureOf(job: AdminJob): JobFailure | null {
	return "sourceOutput" in job ? job.sourceOutput : job.output;
}

export function reasonOf(failure: JobFailure | null): string {
	return failure?.rootCause ?? failure?.message ?? "No failure recorded.";
}
