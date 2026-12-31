import { Context, Layer } from "effect";
import { makeEffectIt } from "#server/runner/adapters/makeEffectIt.ts";
import { clockReading } from "#test/runner/clockReading.ts";

export class LayerClock extends Context.Service<LayerClock, string>()("@shivaedev/test-story/test/LayerClock") {}

const layer = Layer.effect(LayerClock, clockReading);

export const clockApp = makeEffectIt({ layer }).effectApp;

export const liveClockApp = makeEffectIt({ clock: "live", layer }).effectApp;
