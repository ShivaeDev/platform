import { DateTime, Effect } from "effect";
import { deferralOf } from "#server/deferral.ts";
import type { QueueDefinition } from "#server/definition.ts";
import type { DatabaseEngine } from "#test/postgres/databaseEngine.ts";
import { runningIn } from "#test/postgres/engine.ts";
import { idOf } from "#test/postgres/verbs.ts";

export function waitingDeferrals(engine: DatabaseEngine, name: string, queue: Pick<QueueDefinition, "name">) {
	return Effect.map(
		Effect.suspend(() => runningIn(engine, name).inspection.storedJobs(queue)),
		(jobs) =>
			jobs.flatMap((job) => {
				const deferral = job.state === "retry" && job.startedOn === null ? deferralOf(job) : undefined;
				return deferral === undefined ? [] : [{ at: DateTime.fromDateUnsafe(job.startAfter), reason: deferral.reason }];
			}),
	);
}

export function deferralVerbs(engine: DatabaseEngine) {
	return {
		deferrals: (name: string, queue: Pick<QueueDefinition, "name">) =>
			Effect.map(waitingDeferrals(engine, name, queue), (waiting) =>
				waiting.map(({ at, reason }) => ({
					at: engine.work.deferrals.some((asked) => DateTime.toEpochMillis(asked.at) === DateTime.toEpochMillis(at))
						? "the time the worker asked for"
						: DateTime.formatIso(at),
					reason,
				})),
			),
		deferralsKept: (as: string) =>
			Effect.sync(() => {
				const { id } = idOf(engine, as);
				const attempts = engine.work.started.filter((attempt) => attempt.id === id);
				return engine.work.deferrals
					.filter((deferral) => deferral.id === id)
					.map((deferral, index) => {
						const next = attempts[index + 1];
						if (next === undefined) {
							return "has not run again";
						}
						const early = DateTime.toEpochMillis(deferral.at) - next.at;
						return early > 0 ? `ran again ${early} ms early` : "ran again at or after the deferral time";
					});
			}),
		retryCounts: (queue: Pick<QueueDefinition, "name">) =>
			Effect.sync(() => engine.work.started.filter((attempt) => attempt.queue === queue.name).map(({ retryCount }) => retryCount)),
	};
}
