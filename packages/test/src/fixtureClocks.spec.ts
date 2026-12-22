import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { clockApp, liveClockApp } from "#test/clockApp.ts";
import { fixtureClock } from "#test/fixtureClock.ts";

clockApp(
	"a fixture makes its harness and body on the test clock at 0 ms, and its file Layer on the live clock",
	function* ({ clock, harnessClock, layerClock }) {
		yield* outcomes([
			["body's clock", () => clock(), "the test clock at 0 ms"],
			["harness's clock", () => harnessClock(), "the test clock at 0 ms"],
			["Layer's clock", () => layerClock(), "the live clock"],
		]);
	},
);

liveClockApp("a fixture with the live clock option runs its tests on the live clock", function* ({ clock }) {
	expect(yield* clock()).toBe("the live clock");
});

liveClockApp(
	"a test's own clock option wins over its fixture's, for the harness and the body",
	function* ({ clock, harnessClock }) {
		yield* outcomes([
			["body's clock", () => clock(), "the test clock at 0 ms"],
			["harness's clock", () => harnessClock(), "the test clock at 0 ms"],
		]);
	},
	{ clock: "test" },
);

fixtureClock.it(
	"a Clock from the fixture's Layer governs the wrapper, the harness and the body, and wakes a sleep when it advances",
	[],
	function* ({ aSecondPasses, clock, harnessClock, startsSleeping, wokeAt, wrapperClock }) {
		yield* outcomes([
			["wrapper's clock", () => wrapperClock(), [1000]],
			["harness's clock", () => harnessClock(), 1000],
			["body's clock", () => clock(), 1000],
		]);

		yield* startsSleeping();
		expect(yield* wokeAt()).toBeUndefined();

		yield* aSecondPasses();
		expect(yield* wokeAt()).toBe(2000);
	},
);
