import { Effect, Layer } from "effect";
import { makeEffectIt } from "#server/runner/adapters/makeEffectIt.ts";

const { effectApp } = makeEffectIt({ clock: "live", layer: Layer.empty });

effectApp(
	"a test that fails before a slow cleanup",
	function* () {
		yield* Effect.addFinalizer(() => Effect.sleep(200));
		yield* Effect.fail(new Error("the body failed"));
	},
	25,
);
