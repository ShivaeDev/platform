import type { Scope } from "effect";
import type { EffectItTest, RunRequirement } from "#types.ts";

type BodyTest = EffectItTest<Scope.Scope, []>;

export interface BodyTester extends BodyTest {
	readonly fails: BodyTest;
	readonly only: BodyTest;
	readonly runIf: (requirement: RunRequirement) => BodyTest;
	readonly skip: BodyTest;
	readonly skipIf: (condition: boolean) => BodyTest;
}
