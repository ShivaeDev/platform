import { Clock, Effect } from "effect";

// A timer may fire a millisecond early, and what ran then would still see the old day.
export const sleepUntil = Effect.fnUntraced(function* (epochMilliseconds: number) {
	let left = epochMilliseconds - (yield* Clock.currentTimeMillis);
	while (left > 0) {
		yield* Effect.sleep(left);
		left = epochMilliseconds - (yield* Clock.currentTimeMillis);
	}
});
