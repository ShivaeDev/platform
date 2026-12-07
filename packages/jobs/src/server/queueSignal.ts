import { Effect, MutableRef, Option, PubSub, Stream } from "effect";

// pg-boss and LISTEN callbacks report changes synchronously, so a change publishes without suspending; the replayed latest revision lets a waiter that subscribes after a change still see it.
export const queueSignal = Effect.gen(function* () {
	const revision = MutableRef.make(0);
	const changes = yield* PubSub.unbounded<number>({ replay: 1 });
	return {
		changedUnsafe: () => {
			PubSub.publishUnsafe(changes, MutableRef.incrementAndGet(revision));
		},
		revision: Effect.sync(() => MutableRef.get(revision)),
		waitForChange: (after: number): Effect.Effect<number> =>
			Stream.fromPubSub(changes).pipe(
				Stream.filter((current) => current !== after),
				Stream.runHead,
				Effect.map(Option.getOrElse(() => MutableRef.get(revision))),
			),
	};
});
