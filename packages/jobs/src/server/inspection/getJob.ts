import { Effect, Option, Redacted } from "effect";
import { deferralOf } from "#server/deferral.ts";
import { findJobs } from "#server/inspection/adapters/findJobs.ts";
import { readJobFailure } from "#server/readJobFailure.ts";

export const getJob = Effect.fn("PgBossInspection.getJob")(function* (queue: { readonly name: string }, id: string) {
	const [job] = yield* findJobs("getJob", queue.name, { id });
	if (job === undefined) {
		return Option.none();
	}
	const output = deferralOf(job) === undefined ? yield* readJobFailure(queue.name, job.output) : job.output;
	const sourceOutput = yield* readJobFailure(queue.name, job.sourceOutput);
	return Option.some({ ...job, data: Redacted.make(job.data), output, sourceOutput });
});
