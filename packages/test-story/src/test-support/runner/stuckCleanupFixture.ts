import { Effect, Layer } from "effect";
import { it } from "vitest";
import { makeEffectIt } from "#server/runner/adapters/makeEffectIt.ts";

const { effectApp } = makeEffectIt({ layer: Layer.empty });

effectApp(
	"a test whose cleanup never finishes",
	function* () {
		yield* Effect.addFinalizer(() => Effect.never);
		yield* Effect.never;
	},
	25,
);

it("a test after it", () => undefined);
