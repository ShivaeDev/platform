import { it as effectIt, type TestContext } from "@effect/vitest";
import type * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import * as Layer from "effect/Layer";
import * as Scope from "effect/Scope";
import { effectTester } from "#server/runner/adapters/effectTester.ts";
import { reportHiddenFailure } from "#server/runner/adapters/reportHiddenFailure.ts";
import { runEffectTest } from "#server/runner/adapters/runEffectTest.ts";
import { effectOf } from "#server/runner/effectOf.ts";
import type { AnyTestLayer, MakeEffectItOptions } from "#server/runner/types.ts";
import { withLive } from "#server/withLive.ts";

const FIXTURE_NAME = "__effectTestContext";

type EffectFixture<TProvided> = TestContext & {
	readonly [FIXTURE_NAME]: Effect.Effect<Context.Context<TProvided>, unknown>;
};

// Layer.empty is also accepted without losing the services of a non-empty Layer.
function buildTestLayer<TLayer extends AnyTestLayer>(
	layer: TLayer,
	scope: Scope.Closeable,
): Effect.Effect<Context.Context<Layer.Success<TLayer>>, unknown>;
function buildTestLayer(layer: Layer.Layer<never, unknown, never>, scope: Scope.Closeable) {
	return Layer.buildWithScope(layer, scope);
}

function makeFixtureIt<TLayer extends AnyTestLayer>(layer: TLayer) {
	return effectIt.extend(FIXTURE_NAME, { scope: "file" }, ({}, { onCleanup }) => {
		const scope = Effect.runSync(Scope.make());
		onCleanup(() => Effect.runPromise(Scope.close(scope, Exit.void)));
		return Effect.runSync(Effect.cached(withLive(buildTestLayer(layer, scope))));
	});
}

export function makeEffectIt<TTestLayer extends AnyTestLayer>(options: MakeEffectItOptions<TTestLayer>) {
	type Provided = Layer.Success<TTestLayer>;
	const effectApp = effectTester<Provided | Scope.Scope, EffectFixture<Provided>>(
		makeFixtureIt(options.layer),
		options.clock ?? "test",
		(body, clock) =>
			({ __effectTestContext, task }) => {
				const { context } = task;
				const ready = reportHiddenFailure(effectOf(body)(context), context);
				const wrapped = options.around?.(ready) ?? ready;
				return runEffectTest(
					Effect.flatMap(__effectTestContext, (services) => wrapped.pipe(Effect.provide(services), Effect.asVoid)),
					context,
					clock,
				);
			},
	);
	return { effectApp };
}
