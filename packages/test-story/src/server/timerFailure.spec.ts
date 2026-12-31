import { expect } from "vitest";
import { storyRunner } from "#test/storyRunner.ts";

storyRunner.it(
	"a timer that never starts is named with the wait's line, and an earlier story's timer does not count",
	[],
	function* ({ failedAt, outcome, run }) {
		yield* run("timerStories");

		expect(yield* outcome("Timers Story: leaves a timer start unconsumed")).toBe("passed");
		const report = yield* outcome("Timers Story: names a timer that never starts");
		expect(report).toContain('Signal "sleep for 1000ms" never arrived: the live-time deadline expired.\nLast value seen: (no values received)');
		expect(report).toContain("wait until a sleep for 1 second starts");
		expect(yield* failedAt("Timers Story: names a timer that never starts")).toMatch(
			/^(?:packages\/test-story\/)?src\/test-support\/timerStories\.ts:\d+:\d+$/u,
		);
	},
);
