import { Effect } from "effect";
import { outcomes } from "#server/outcomes.ts";
import { withLive } from "#server/withLive.ts";
import { clockApp } from "#test/runner/clockApp.ts";
import { clockReading } from "#test/runner/clockReading.ts";

clockApp("a live region sleeps on the live clock and leaves the test clock at 0 ms", function* () {
	const clockInRegion = yield* withLive(Effect.andThen(Effect.sleep("1 millis"), clockReading));

	yield* outcomes([
		["clock in the region", clockInRegion, "the live clock"],
		["clock after the region", () => clockReading, "the test clock at 0 ms"],
	]);
});
