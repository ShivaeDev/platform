import { Clock, Effect } from "effect";
import * as TestClock from "effect/testing/TestClock";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { clockReading } from "#test/clockReading.ts";
import { driveClock } from "#test/driveClock.ts";
import { withLive } from "#withLive.ts";

interface LiveRegionEngine {
	clockAfterwards: string | undefined;
	regionClock: string | undefined;
	waitMillis: number;
	withoutTestClock: boolean;
}

export const liveRegion = storyKit({
	create: (): LiveRegionEngine => ({ clockAfterwards: undefined, regionClock: undefined, waitMillis: 0, withoutTestClock: false }),
	inspect: (engine) => engine,
	name: "live region",
	stages: ["clock"],
	verbs: (engine, story) => ({
		clockAfterwards: () => Effect.sync(() => engine.clockAfterwards),
		clockInRegion: () => Effect.sync(() => engine.regionClock),
		runsLiveRegion: () => {
			story.tell("a live region reads its clock and sleeps for 30 milliseconds");
			const running = Effect.gen(function* () {
				yield* withLive(
					Effect.gen(function* () {
						engine.regionClock = yield* clockReading;
						const started = yield* Clock.currentTimeMillis;
						yield* Effect.sleep("30 millis");
						engine.waitMillis = (yield* Clock.currentTimeMillis) - started;
					}),
				);
				engine.clockAfterwards = yield* clockReading;
			});
			return driveClock(engine.withoutTestClock ? running : Effect.provide(running, TestClock.layer()));
		},
		waitMillis: () => Effect.sync(() => engine.waitMillis),
	}),
});

export const withoutTestClock = liveRegion.trait("clock", "the region starts on a controlled Clock without TestClock's controls", (engine) => {
	engine.withoutTestClock = true;
});
