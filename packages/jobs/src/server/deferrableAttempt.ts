import { Clock, DateTime, Effect, Schema } from "effect";
import { settleDeferral } from "#server/adapters/settleDeferral.ts";
import { deferredAttempt } from "#server/deferral.ts";
import { RetryAt } from "#server/definition.ts";
import type { JobAttempt } from "#server/job.ts";

const recordDeferral = Effect.fnUntraced(function* (at: string, reason: string) {
	const span = yield* Effect.currentSpan.pipe(Effect.orDie);
	span.event("job.deferred", yield* Clock.currentTimeNanos, { at, reason });
});

export function deferrableAttempt<A, E, R>(effect: Effect.Effect<A, E, R>, job: JobAttempt) {
	return effect.pipe(
		Effect.catchIf(Schema.is(RetryAt), (error) => {
			const at = DateTime.formatIso(error.at);
			return settleDeferral(job, at, error.reason).pipe(
				Effect.flatMap((settled) => {
					if (settled.claimed && !settled.deferred) {
						return Effect.fail(error);
					}
					return (settled.deferred ? recordDeferral(at, error.reason) : Effect.void).pipe(Effect.as(deferredAttempt));
				}),
			);
		}),
	);
}
