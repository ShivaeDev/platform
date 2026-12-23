import { it as effectIt, type TestContext } from "@effect/vitest";
import { Effect, type Scope } from "effect";
import type { TestAPI } from "vitest";
import { effectTester, splitOptions } from "#adapters/effectTester.ts";
import { reportHiddenFailure } from "#adapters/reportHiddenFailure.ts";
import { runEffectTest } from "#adapters/runEffectTest.ts";
import { type Body, effectOf } from "#effectOf.ts";
import type { EffectClock, EffectIt, EffectItTester, EffectTest, EffectTestOptions } from "#types.ts";

function bodyOf(body: Body<[context: TestContext], Scope.Scope>, clock: EffectClock) {
	return (context: TestContext) => runEffectTest(reportHiddenFailure(Effect.asVoid(effectOf(body)(context)), context), context, clock);
}

function bodyTester(defaultClock: EffectClock): EffectItTester {
	return Object.assign(effectTester(effectIt, defaultClock, bodyOf), {
		each:
			<TItem>(cases: readonly TItem[]): EffectTest<Scope.Scope, [item: TItem]> =>
			(name: string, body: Body<[item: TItem], Scope.Scope>, options?: number | EffectTestOptions) => {
				const { clock, vitest } = splitOptions(options, defaultClock);
				effectIt.for(cases)(name, vitest, (item, context) => bodyOf(() => effectOf(body)(item), clock)(context));
			},
	});
}

const testers: Record<PropertyKey, unknown> = {};

const vitestTests = new Proxy<TestAPI>(effectIt, {
	get: (target, key, receiver) => (Object.hasOwn(testers, key) ? testers[key] : Reflect.get(target, key, receiver)),
	set: (_target, key, value) => Reflect.set(testers, key, value),
});

export const it: EffectIt = Object.assign(vitestTests, {
	effect: bodyTester("test"),
	live: bodyTester("live"),
});
