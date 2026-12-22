import { Effect, Layer, type Scope } from "effect";
import { makeEffectIt } from "#adapters/makeEffectIt.ts";
import { it } from "#it.ts";
import { note, releasedOnClose } from "#test/lifecycleLog.ts";
import type { EffectItTest } from "#types.ts";

const { effectApp } = makeEffectIt({ layer: Layer.empty, makeHarness: () => Effect.void });

const tables: readonly (readonly [string, EffectItTest<Scope.Scope, [item: string]>])[] = [
	["fixture", effectApp.each(["alpha", "beta"])],
	["it.effect", it.effect.each(["alpha", "beta"])],
	["it.live", it.live.each(["alpha", "beta"])],
];

for (const [name, table] of tables) {
	table(`${name} case %s`, function* (item) {
		yield* releasedOnClose(`${name}'s ${item}`);
		yield* note(`${name} received ${item}`);
	});
}
