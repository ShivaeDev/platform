import type { TestContext, TestOptions } from "@effect/vitest";
import { announce } from "#server/runner/adapters/announce.ts";
import type { Body } from "#server/runner/effectOf.ts";
import type { EffectClock, EffectTest, EffectTester, EffectTestOptions, RunRequirement } from "#server/runner/types.ts";

type VitestTest<TContext> = (name: string, options: TestOptions, body: (context: TContext) => Promise<void>) => void;

interface VitestTester<TContext> extends VitestTest<TContext> {
	readonly fails: VitestTest<TContext>;
	readonly only: VitestTest<TContext>;
	readonly skip: VitestTest<TContext>;
}

function splitOptions(options: number | EffectTestOptions | undefined, defaultClock: EffectClock) {
	const { clock = defaultClock, ...vitest } = typeof options === "number" ? { timeout: options } : (options ?? {});
	return { clock, vitest };
}

// `bodyOf` makes the function that Vitest runs, because Vitest reads the fixtures that a test needs from that function's own parameters.
export function effectTester<R, TContext>(
	vitest: VitestTester<TContext>,
	defaultClock: EffectClock,
	bodyOf: (body: Body<[context: TestContext], R>, clock: EffectClock) => (context: TContext) => Promise<void>,
): EffectTester<R> {
	function register(test: VitestTest<TContext>, unmet?: RunRequirement): EffectTest<R> {
		return (name: string, body: Body<[context: TestContext], R>, options?: number | EffectTestOptions) => {
			const split = splitOptions(options, defaultClock);
			test(name, split.vitest, bodyOf(body, split.clock));
			// Announced once Vitest accepts the declaration, so a caller that retries a refused one prints a single notice.
			if (unmet !== undefined) {
				announce(`${name} skipped: ${unmet.requirement}`);
			}
		};
	}
	return Object.assign(register(vitest), {
		fails: register(vitest.fails),
		only: register(vitest.only),
		runIf: (requirement: RunRequirement) => (requirement.configured ? register(vitest) : register(vitest.skip, requirement)),
		skip: register(vitest.skip),
	});
}
