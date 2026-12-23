import { Layer, type Scope } from "effect";
import { makeEffectIt } from "#adapters/makeEffectIt.ts";
import { it } from "#it.ts";
import type { EffectTester } from "#types.ts";

export const bodyTesters: readonly (readonly [string, EffectTester<Scope.Scope>])[] = [
	["fixture", makeEffectIt({ layer: Layer.empty }).effectApp],
	["it.effect", it.effect],
	["it.live", it.live],
];
