import { Effect, Layer, type Scope } from "effect";
import { makeEffectIt } from "#adapters/makeEffectIt.ts";
import { it } from "#it.ts";
import type { EffectItTest, RunRequirement } from "#types.ts";

type BodyTest = EffectItTest<Scope.Scope, []>;

interface BodyTester extends BodyTest {
	readonly fails: BodyTest;
	readonly only: BodyTest;
	readonly runIf: (requirement: RunRequirement) => BodyTest;
	readonly skip: BodyTest;
}

export const bodyTesters: readonly (readonly [string, BodyTester])[] = [
	["fixture", makeEffectIt({ layer: Layer.empty, makeHarness: () => Effect.void }).effectApp],
	["it.effect", it.effect],
	["it.live", it.live],
];
