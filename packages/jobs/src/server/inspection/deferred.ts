import { DateTime, Effect, Option } from "effect";
import { deferralOf } from "#server/deferral.ts";
import { storedJobs } from "#server/inspection/storedJobs.ts";

export const deferred = Effect.fn("PgBossInspection.deferred")(function* (queue: { readonly name: string }) {
	const jobs = yield* storedJobs(queue);
	return jobs.flatMap((job) => {
		const deferral = job.state === "retry" && job.startedOn === null ? deferralOf(job) : undefined;
		return deferral === undefined ? [] : Option.toArray(DateTime.make(job.startAfter)).map((at) => ({ at, reason: deferral.reason }));
	});
});
