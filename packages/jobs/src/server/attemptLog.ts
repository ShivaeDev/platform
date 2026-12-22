import { type Cause, Effect } from "effect";
import { isPermanent } from "#server/isPermanent.ts";
import type { WorkerJob } from "#server/job.ts";

function attemptLogged(name: string, job: WorkerJob<unknown>, outcome: "deadline" | "failed", line: Effect.Effect<void>) {
	return Effect.annotateLogs(line, { "job.attempt": job.retryCount + 1, "job.id": job.id, "job.outcome": outcome, "job.queue": name });
}

// An alert on error lines then fires once for each job that is lost, however often it was tried.
function logAt(retries: boolean) {
	return retries ? Effect.logWarning : Effect.logError;
}

export function deadlineLogged(name: string, job: WorkerJob<unknown>) {
	const log = logAt(job.retryCount < job.retryLimit);
	return attemptLogged(name, job, "deadline", log(`Job attempt hit its ${job.expireInSeconds}s deadline`));
}

export function failureLogged(name: string, job: WorkerJob<unknown>, cause: Cause.Cause<unknown>) {
	const log = logAt(job.retryCount < job.retryLimit && !isPermanent(cause));
	return attemptLogged(name, job, "failed", log("Job attempt failed", cause));
}
