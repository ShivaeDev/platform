import { Layer } from "effect";
import { makeEffectIt } from "#server/runner/adapters/makeEffectIt.ts";
import { note } from "#test/runner/lifecycleLog.ts";

const { effectApp } = makeEffectIt({ layer: Layer.empty });

effectApp("other", () => note("other"));
effectApp.only("only", () => note("only"));
