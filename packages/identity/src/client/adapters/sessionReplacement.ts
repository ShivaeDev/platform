import { Effect, Latch } from "effect";

// The page has one credential, whichever client sends it. The server ends the old session before the page holds the new one, so in between it would answer "nobody".
const settled = Latch.makeUnsafe(true);

export const sessionSettled = settled.await;

export function replacesSession<TInput, A, E>(change: (input: TInput) => Effect.Effect<A, E>): (input: TInput) => Effect.Effect<A, E> {
	return (input) =>
		Effect.acquireUseRelease(
			settled.close,
			() => change(input),
			() => settled.open,
		);
}
