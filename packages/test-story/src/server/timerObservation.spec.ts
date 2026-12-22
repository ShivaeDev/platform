import { DateTime, Duration } from "effect";
import { expect } from "vitest";
import { outcomes } from "#server/outcomes.ts";
import { pinnedTimers, timers } from "#test/timers.ts";

const PINNED_AT = DateTime.makeUnsafe("2026-10-19T12:00:00.000Z");

pinnedTimers.it(
	"waits until the task sleeps, then passes the time and returns what the task completes",
	[],
	function* ({ starts, waitForTimer, timePasses, time }) {
		yield* starts("delivery", ["1 second", "1 second"]);
		yield* waitForTimer("1 second");
		expect(yield* time()).toBe(0);
		expect(yield* timePasses("2 seconds")).toBe("delivery");
		expect(yield* time()).toBe(2000);

		expect(yield* waitForTimer("1 second")).toBe(1000);
	},
	{ clock: "test" },
);

timers.it(
	"keeps each timer until the story asks for it, past other timers and a cancelled wait",
	[],
	function* ({ cancelWait, starts, timePasses, waitForTimer, waitsInBackground }) {
		yield* waitsInBackground("1 second");
		yield* cancelWait();
		yield* starts("unrelated", ["1 hour"]);
		yield* starts("first", ["1 second"]);
		yield* starts("second", ["1 second"]);

		yield* outcomes([
			["first task", () => timePasses("1 second"), "first"],
			["first timer", () => waitForTimer("1 second"), 1000],
			["second timer", () => waitForTimer("1 second"), 1000],
			["second task", () => timePasses(0), "second"],
		]);
	},
);

timers.it(
	"a timer that does not start, or sleeps on a live clock, fails the wait and leaves the story's time alone",
	[],
	function* ({ ending, startsLive, startsOnNestedLiveClock, time, waitWithoutTimer }) {
		yield* startsLive("live delivery", ["1 millis"]);
		yield* startsOnNestedLiveClock("nested delivery", "1 millis");
		yield* waitWithoutTimer("1 millis");

		expect(ending()).toContain('Signal "sleep for 1ms" never arrived: the live-time deadline expired.');
		expect(yield* time()).toBe(0);
	},
);

timers.it(
	"a pinned story keeps its instant and moves on from it",
	[],
	function* ({ starts, waitForTimer, timePasses, time }) {
		yield* starts("delivery", ["1 second"]);
		yield* waitForTimer("1 second");
		expect(yield* time()).toBe(DateTime.toEpochMillis(PINNED_AT));

		yield* timePasses("1 second");

		expect(yield* time()).toBe(DateTime.toEpochMillis(PINNED_AT) + Duration.toMillis("1 second"));
	},
	{ clock: PINNED_AT },
);
