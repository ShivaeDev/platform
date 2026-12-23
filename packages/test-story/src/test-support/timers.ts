import { DateTime, Duration, Effect, Queue } from "effect";
import { storyKit } from "#server/storyKit.ts";
import { passes, untilTimer } from "#server/watchedClock.ts";
import { background } from "#test/attempt.ts";
import { drivenClock } from "#test/drivenClock.ts";

function timerKit(clock: "test" | DateTime.Utc = "test") {
	return storyKit({
		clock,
		*create() {
			return {
				clock: yield* drivenClock,
				completed: yield* Queue.unbounded<string>(),
				running: background(),
			};
		},
		name: "timers",
		stages: [],
		verbs: (engine, story) => {
			function starts(name: string, intervals: readonly Duration.Input[]) {
				story.tell(`${name} starts`);
				const task = Effect.forEach(intervals, (interval) => Effect.sleep(interval).pipe(Effect.andThen(Queue.offer(engine.completed, name))));
				return engine.clock.run(task).pipe(Effect.forkScoped, Effect.asVoid);
			}
			return {
				cancelWait: () => engine.running.cancel("timer wait"),
				starts,
				time: () => engine.clock.time,
				timePasses: (interval: Duration.Input) => {
					story.tell(`${interval} pass and the task completes`);
					return engine.clock.run(passes(interval, Queue.take(engine.completed)));
				},
				waitForTimer: (interval: Duration.Input, options?: { readonly timeout: Duration.Input }) => {
					story.tell(`wait until a sleep for ${interval} starts`);
					const wait = untilTimer(interval, options).pipe(Effect.map(Duration.toMillis));
					return options === undefined ? engine.clock.run(wait) : engine.clock.drive(wait);
				},
				waitsInBackground: (interval: Duration.Input) => engine.running.starts("timer wait", engine.clock.run(untilTimer(interval))),
			};
		},
	});
}

export const timers = timerKit();
export const pinnedTimers = timerKit(DateTime.makeUnsafe("2026-10-17T12:34:56.000Z"));
