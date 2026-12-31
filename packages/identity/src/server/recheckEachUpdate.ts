import { Context, Deferred, Effect, Queue } from "effect";
import { type Rpc, RpcSchema } from "effect/rpc";
import { sleepUntil } from "@shivaedev/changes/sleepUntil.ts";
import { SessionRecheck } from "#server/SessionRecheck.ts";

// `now` finds out again who calls. It fails once they have lost their access, and that failure ends the stream. When the guard asked
// isAhead, `now` runs at that moment too, because access that ends by itself is no change that anybody announces.
export function recheckEachUpdate<TError, TServices>(
	rpc: Rpc.AnyWithProps,
	now: Effect.Effect<Context.Context<never>, TError, TServices>,
	turns = { at: Number.POSITIVE_INFINITY },
) {
	return <A, E, R>(effect: Effect.Effect<A, E, R>) => {
		if (!RpcSchema.isStreamSchema(rpc.successSchema)) {
			return effect;
		}
		return Effect.gen(function* () {
			const outer = yield* SessionRecheck;
			const asked = yield* Queue.unbounded<Deferred.Deferred<Context.Context<never>>>();
			const recheck = Effect.gen(function* () {
				const answer = yield* Deferred.make<Context.Context<never>>();
				yield* Queue.offer(asked, answer);
				return yield* Deferred.await(answer);
			});
			const answers = Effect.gen(function* () {
				yield* Effect.raceFirst(Queue.peek(asked), sleepUntil(turns.at));
				const waiting = yield* Queue.clear(asked);
				turns.at = Number.POSITIVE_INFINITY;
				const caller = yield* now;
				yield* Effect.forEach(waiting, (answer) => Deferred.succeed(answer, caller), { discard: true });
			}).pipe(Effect.forever);
			return yield* Effect.raceFirst(
				Effect.provideService(
					effect,
					SessionRecheck,
					Effect.zipWith(outer, recheck, (before, current) => Context.merge(before, current)),
				),
				answers,
			);
		});
	};
}
