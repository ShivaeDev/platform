import { Effect } from "effect";
import { TestClock } from "effect/testing";
import { withLive } from "@shivaedev/test/withLive.ts";

// The waits before a retry are jittered, so no single step of the clock is sure to meet them.
export function timePasses<A, E, R>(arrival: Effect.Effect<A, E, R>): Effect.Effect<A, E, R> {
	const second = Effect.andThen(TestClock.adjust("1 second"), withLive(Effect.sleep("5 millis")));
	return Effect.raceFirst(arrival, Effect.forever(second));
}
