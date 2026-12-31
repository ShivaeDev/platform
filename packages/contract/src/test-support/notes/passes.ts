import { Clock, Duration, Effect, Stream } from "effect";
import { TestClock } from "effect/testing";
import type { WatchedClock } from "@shivaedev/test-story/server/watchedClock.ts";
import type { NotesApp } from "#test/notes/story.ts";

const HEARTBEAT = Duration.toMillis("5 seconds");

// An open connection is asked every five seconds whether it still lives, and its answer needs real time. So the clock stops for each one.
export const passes = Effect.fnUntraced(function* ({ computers }: NotesApp, duration: Duration.Input) {
	for (let left = Duration.toMillis(duration); left > 0; left -= HEARTBEAT) {
		yield* TestClock.adjust(Math.min(left, HEARTBEAT));
		yield* Effect.forEach(computers, ({ heartbeat }) => heartbeat, { discard: true });
	}
});

function isWatched(clock: Clock.Clock): clock is WatchedClock {
	return "sleepStarts" in clock;
}

// What was lost comes back after a wait, so the clock moves on by exactly the wait that each new try begins.
export function passesUntil<A, E, R>(app: NotesApp, arrival: Effect.Effect<A, E, R>): Effect.Effect<A, E, R> {
	const retries = Clock.clockWith((clock) =>
		isWatched(clock)
			? Stream.runForEach(
					Stream.filter(clock.sleepStarts, (wait) => Duration.toSeconds(wait) < 15),
					(wait) => passes(app, wait),
				)
			: Effect.die("The notes app runs on a watched clock"),
	);
	return Effect.raceFirst(arrival, Effect.andThen(retries, Effect.never));
}
