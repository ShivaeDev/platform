import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { liveRegion } from "#test/liveRegion.ts";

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
