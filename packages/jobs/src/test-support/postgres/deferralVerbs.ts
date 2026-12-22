import { DateTime, Effect } from "effect";
import type { QueueDefinition } from "#server/definition.ts";
import type { DatabaseEngine } from "#test/postgres/databaseEngine.ts";
import { runningIn } from "#test/postgres/engine.ts";
import { idOf } from "#test/postgres/verbs.ts";

export const waitingDeferrals = Effect.fnUntraced(function* (engine: DatabaseEngine, name: string, queue: Pick<QueueDefinition, "name">) {
	const inspection = yield* runningIn(engine, name).jobs.inspection();
	return yield* inspection.deferred(queue);
});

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
		handlerCounts: (queue: Pick<QueueDefinition, "name">) =>
			Effect.sync(() =>
				engine.work.started.filter((attempt) => attempt.queue === queue.name).map(({ retryCount, deferralCount }) => ({ deferralCount, retryCount })),
			),
	};
}
