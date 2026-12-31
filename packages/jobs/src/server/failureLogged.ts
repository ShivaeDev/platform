import { Cause, Effect, Schema } from "effect";
import type { JobWithMetadata } from "pg-boss";
import { DeadlineReached } from "#server/DeadlineReached.ts";
import { isPermanent } from "#server/isPermanent.ts";

export function failureLogged(name: string, job: JobWithMetadata<unknown>, cause: Cause.Cause<unknown>) {
	// An alert on error lines then fires once for each job that is lost, however often it was tried.
	const log = job.retryCount < job.retryLimit && !isPermanent(cause) ? Effect.logWarning : Effect.logError;
	const error = Cause.squash(cause);
	const late = Schema.is(DeadlineReached)(error);
	return Effect.annotateLogs(late ? log(error.message) : log("Job attempt failed", cause), {
		"job.attempt": job.retryCount + 1,
		"job.id": job.id,
		"job.outcome": late ? "deadline" : "failed",
		"job.queue": name,
	});
}
