import { Clock, Duration, Effect, Stream } from "effect";
import type { WatchedClock } from "@shivaedev/test-story/server/watchedClock.ts";
import type { Page } from "#test/notes/page.ts";
import { passes } from "#test/notes/passes.ts";

function isWatched(clock: Clock.Clock): clock is WatchedClock {
	return "sleepStarts" in clock;
}

// What was lost comes back after a wait, so the clock moves on by exactly the wait that each new try begins. Five seconds are a heartbeat.
export function timePasses<A, E, R>(pages: ReadonlyMap<string, Page>, arrival: Effect.Effect<A, E, R>): Effect.Effect<A, E, R> {
	const retries = Clock.clockWith((clock) =>
		isWatched(clock)
			? Stream.runForEach(
					Stream.filter(clock.sleepStarts, (wait) => Duration.toSeconds(wait) < 15 && Duration.toSeconds(wait) !== 5),
					(wait) => passes(pages, wait),
				)
			: Effect.die("The notes app runs on a watched clock"),
	);
	return Effect.raceFirst(arrival, Effect.andThen(retries, Effect.never));
}
