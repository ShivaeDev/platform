import { it as effectIt, type TestContext } from "@effect/vitest";
import * as Effect from "effect/Effect";
import type * as Scope from "effect/Scope";
import { effectTester, splitOptions } from "#adapters/effectTester.ts";
import { reportHiddenFailure } from "#adapters/reportHiddenFailure.ts";
import { runEffectTest } from "#adapters/runEffectTest.ts";
import { type Body, effectOf } from "#effectOf.ts";
import type { EffectClock, EffectItTester, EffectTest, EffectTestOptions } from "#types.ts";

function bodyOf(body: Body<[context: TestContext], Scope.Scope>, clock: EffectClock) {
	return (context: TestContext) => runEffectTest(reportHiddenFailure(Effect.asVoid(effectOf(body)(context)), context), context, clock);
}

export function bodyTester(defaultClock: EffectClock): EffectItTester {
	return Object.assign(effectTester(effectIt, defaultClock, bodyOf), {
		each:
			<TItem>(cases: readonly TItem[]): EffectTest<Scope.Scope, [item: TItem]> =>
			(name: string, body: Body<[item: TItem], Scope.Scope>, options?: number | EffectTestOptions) => {
				const { clock, vitest } = splitOptions(options, defaultClock);
				effectIt.for(cases)(name, vitest, (item, context) => bodyOf(() => effectOf(body)(item), clock)(context));
			},
	});
}
