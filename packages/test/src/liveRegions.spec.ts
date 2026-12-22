import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { liveRegion, withoutTestClock } from "#test/liveRegion.ts";

liveRegion.it(
	"a live region sleeps on the live clock and leaves the test clock at 0 ms",
	[],
	function* ({ clockAfterwards, clockInRegion, runsLiveRegion, waitMillis }) {
		yield* runsLiveRegion();

		yield* outcomes([
			["clock in the region", () => clockInRegion(), "the live clock"],
			["milliseconds spent waiting", () => waitMillis(), 30],
			["clock after the region", () => clockAfterwards(), "the test clock at 0 ms"],
		]);
	},
);

liveRegion.it(
	"on a clock that is already live, a live region runs as it is",
	[withoutTestClock],
	function* ({ clockInRegion, runsLiveRegion, waitMillis }) {
		yield* runsLiveRegion();

		yield* outcomes([
			["clock in the region", () => clockInRegion(), "the live clock"],
			["milliseconds spent waiting", () => waitMillis(), 30],
		]);
	},
);
