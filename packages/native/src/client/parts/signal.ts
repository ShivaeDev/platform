import { Effect, Queue } from "effect";

// A signal that any callback may give and one loop takes. Those given before it is taken count as one.
export const signal = Effect.gen(function* () {
	const given = yield* Queue.sliding<void>(1);
	return yield* Effect.sync(() => ({
		give: () => {
			Queue.offerUnsafe(given, undefined);
		},
		given,
	}));
});
