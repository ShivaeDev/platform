import { Context, Deferred, Effect, Queue } from "effect";
import { type Rpc, RpcSchema } from "effect/rpc";
import { SessionRecheck } from "#server/SessionRecheck.ts";

// `now` finds out again who calls. It fails once they have lost their access, and that failure ends the stream.
export function recheckEachUpdate<TError, TServices>(rpc: Rpc.AnyWithProps, now: Effect.Effect<Context.Context<never>, TError, TServices>) {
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
			const answers = Queue.take(asked).pipe(
				Effect.flatMap((answer) => Effect.flatMap(now, (caller) => Deferred.succeed(answer, caller))),
				Effect.forever,
			);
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
