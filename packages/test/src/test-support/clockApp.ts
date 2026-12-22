import { Context, Effect, Layer } from "effect";
import { makeEffectIt } from "#adapters/makeEffectIt.ts";
import { clockReading } from "#test/clockReading.ts";

class AcquisitionClock extends Context.Service<AcquisitionClock, string>()("@shivaedev/test/test/AcquisitionClock") {}

const layer = Layer.effect(AcquisitionClock, clockReading);

const makeHarness = Effect.fn("ClockApp.makeHarness")(function* () {
	const harnessClock = yield* clockReading;
	return {
		clock: () => clockReading,
		harnessClock: () => Effect.succeed(harnessClock),
		layerClock: () => Effect.service(AcquisitionClock),
	};
});

export const clockApp = makeEffectIt({ layer, makeHarness }).effectApp;

export const liveClockApp = makeEffectIt({ clock: "live", layer, makeHarness }).effectApp;
