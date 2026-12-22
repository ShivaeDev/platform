import { Clock, Duration, Effect, Stream } from "effect";
import { TestClock } from "effect/testing";
import type { WatchedClock } from "@shivaedev/test-story/server/watchedClock.ts";

function isWatched(clock: Clock.Clock): clock is WatchedClock {
	return "sleepStarts" in clock;
}

// A retry waits for a jittered time, so the clock moves on by exactly the wait that each one begins. A heartbeat waits longer.
export function timePasses<A, E, R>(arrival: Effect.Effect<A, E, R>): Effect.Effect<A, E, R> {
	const retries = Clock.clockWith((clock) =>
		isWatched(clock)
			? Stream.runForEach(Stream.filter(clock.sleepStarts, Duration.isLessThan(Duration.seconds(15))), TestClock.adjust)
			: Effect.die("The notes app runs on a watched clock"),
	);
	return Effect.raceFirst(arrival, Effect.andThen(retries, Effect.never));
}
