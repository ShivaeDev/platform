import { it as effectIt, type TestContext, type TestOptions } from "@effect/vitest";
import { Effect, type Scope } from "effect";
import type { TestAPI } from "vitest";
import { announce } from "#adapters/announce.ts";
import { reportHiddenFailure } from "#adapters/reportHiddenFailure.ts";
import { runEffectTest } from "#adapters/runEffectTest.ts";
import { type Body, effectOf } from "#effectOf.ts";
import type { EffectClock, EffectIt, EffectItTest, EffectItTester, RunRequirement } from "#types.ts";

function testOptions(options?: number | TestOptions): TestOptions {
	return typeof options === "number" ? { timeout: options } : (options ?? {});
}

function bodyTest(register: TestAPI["fails"], clock: EffectClock, unmet?: RunRequirement): EffectItTest<Scope.Scope> {
	return (name: string, body: Body<[context: TestContext], Scope.Scope>, options?: number | TestOptions) => {
		register(name, testOptions(options), (context) => runEffectTest(reportHiddenFailure(effectOf(body)(context), context), context, clock));
		if (unmet !== undefined) {
			announce(`${name} skipped: ${unmet.requirement}`);
		}
	};
}

function bodyTester(register: TestAPI, clock: EffectClock): EffectItTester<Scope.Scope> {
	return Object.assign(bodyTest(register, clock), {
		each:
			<TItem>(cases: readonly TItem[]): EffectItTest<Scope.Scope, [item: TItem]> =>
			(name: string, body: Body<[item: TItem], Scope.Scope>, options?: number | TestOptions) =>
				register.for(cases)(name, testOptions(options), (item, context) =>
					runEffectTest(reportHiddenFailure(Effect.asVoid(effectOf(body)(item)), context), context, clock),
				),
		fails: bodyTest(register.fails, clock),
		only: bodyTest(register.only, clock),
		runIf: (requirement: RunRequirement) => (requirement.configured ? bodyTest(register, clock) : bodyTest(register.skip, clock, requirement)),
		skip: bodyTest(register.skip, clock),
	});
}

const testers: Record<PropertyKey, unknown> = {};

const vitestTests = new Proxy<TestAPI>(effectIt, {
	get: (target, key, receiver) => (Object.hasOwn(testers, key) ? testers[key] : Reflect.get(target, key, receiver)),
	set: (_target, key, value) => Reflect.set(testers, key, value),
});

export const it: EffectIt = Object.assign(vitestTests, {
	effect: bodyTester(effectIt, "test"),
	live: bodyTester(effectIt, "live"),
});
