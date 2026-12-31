import { Effect } from "effect";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { it } from "#it.ts";
import { clockReading } from "#test/clockReading.ts";
import { withLive } from "#withLive.ts";

it.effect("a live region sleeps on the live clock and leaves the test clock at 0 ms", function* () {
	const clockInRegion = yield* withLive(Effect.andThen(Effect.sleep("1 millis"), clockReading));

	yield* outcomes([
		["clock in the region", clockInRegion, "the live clock"],
		["clock after the region", () => clockReading, "the test clock at 0 ms"],
	]);
});
