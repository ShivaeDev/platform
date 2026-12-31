import { Effect, Layer } from "effect";
import { makeEffectIt } from "#server/runner/adapters/makeEffectIt.ts";
import { note } from "#test/runner/lifecycleLog.ts";

const { effectApp } = makeEffectIt({ layer: Layer.empty });

effectApp.fails("fails", () => Effect.andThen(note("fails"), Effect.fail("the expected failure")));
effectApp.skip("skip", () => note("skip"));
effectApp.runIf({ configured: true, requirement: "set nothing, since it is met" })("runIf met", () => note("runIf met"));
effectApp.runIf({ configured: false, requirement: "set VARIANT_TEST_URL to run it" })("runIf unmet", () => note("runIf unmet"));
