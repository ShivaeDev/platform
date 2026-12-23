import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { clockApp, LayerClock, liveClockApp } from "#test/clockApp.ts";
import { clockReading } from "#test/clockReading.ts";
import { fixtureClock } from "#test/fixtureClock.ts";

clockApp("a fixture runs its body on the test clock at 0 ms, and makes its file Layer on the live clock", function* () {
	const layerClock = yield* LayerClock;
	yield* outcomes([
		["body's clock", () => clockReading, "the test clock at 0 ms"],
		["Layer's clock", layerClock, "the live clock"],
	]);
});

liveClockApp("a fixture with the live clock option runs its tests on the live clock", function* () {
	expect(yield* clockReading).toBe("the live clock");
});

liveClockApp(
	"a test's own clock option wins over its fixture's",
	function* () {
		expect(yield* clockReading).toBe("the test clock at 0 ms");
	},
	{ clock: "test" },
);

fixtureClock.it(
	"a Clock from the fixture's Layer governs the wrapper, the kit and the body, and wakes a sleep when it advances",
	[],
	function* ({ aSecondPasses, clock, kitClock, startsSleeping, wokeAt, wrapperClock }) {
		yield* outcomes([
			["wrapper's clock", () => wrapperClock(), [1000]],
			["kit's clock", () => kitClock(), 1000],
			["body's clock", () => clock(), 1000],
		]);

		yield* startsSleeping();
		expect(yield* wokeAt()).toBeUndefined();

		yield* aSecondPasses();
		expect(yield* wokeAt()).toBe(2000);
	},
);
