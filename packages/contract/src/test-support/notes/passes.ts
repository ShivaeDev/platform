import { Duration, Effect } from "effect";
import { TestClock } from "effect/testing";
import type { Page } from "#test/notes/page.ts";

const HEARTBEAT = Duration.toMillis("5 seconds");

// An open connection is asked every five seconds whether it still lives, and its answer needs real time. So the clock stops for each one.
export const passes = Effect.fnUntraced(function* (pages: ReadonlyMap<string, Page>, duration: Duration.Input) {
	for (let left = Duration.toMillis(duration); left > 0; left -= HEARTBEAT) {
		yield* TestClock.adjust(Math.min(left, HEARTBEAT));
		yield* Effect.forEach(pages.values(), ({ device }) => device.heartbeat, { discard: true });
	}
});
