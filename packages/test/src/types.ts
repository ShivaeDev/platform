import type { TestContext, TestOptions } from "@effect/vitest";
import type { DateTime, Effect, Layer, Scope } from "effect";
import type { TestAPI } from "vitest";

export type AnyTestLayer = Layer.Layer<any, any, never> | Layer.Layer<never, any, never>;

export type EffectClock = "test" | "live" | DateTime.Utc;

// A skipped test names what it needs, so a green run never hides that it ran nothing.
export interface RunRequirement {
	readonly configured: boolean;
	readonly requirement: string;
}

export type EffectTestOptions = TestOptions & {
	readonly clock?: EffectClock;
};

export interface EffectTest<R, TArgs extends readonly unknown[] = [context: TestContext]> {
	<TEffect extends Effect.Effect<unknown, unknown, R>, A>(
		name: string,
		body: (...args: TArgs) => Generator<TEffect, A, never>,
		options?: number | EffectTestOptions,
	): void;
	<A, E>(name: string, body: (...args: TArgs) => Effect.Effect<A, E, R>, options?: number | EffectTestOptions): void;
}

export interface EffectTester<R> extends EffectTest<R> {
	readonly fails: EffectTest<R>;
	readonly only: EffectTest<R>;
	readonly runIf: (requirement: RunRequirement) => EffectTest<R>;
	readonly skip: EffectTest<R>;
}

export interface MakeEffectItOptions<TTestLayer extends AnyTestLayer> {
	readonly around?:
		| (<A, E>(
				effect: Effect.Effect<A, E, Layer.Success<TTestLayer> | Scope.Scope>,
		  ) => Effect.Effect<A, unknown, Layer.Success<TTestLayer> | Scope.Scope>)
		| undefined;
	readonly clock?: EffectClock | undefined;
	readonly layer: TTestLayer;
}

export interface EffectItTester extends EffectTester<Scope.Scope> {
	readonly each: <TItem>(cases: readonly TItem[]) => EffectTest<Scope.Scope, [item: TItem]>;
}

export type EffectIt = TestAPI & {
	readonly effect: EffectItTester;
	readonly live: EffectItTester;
};
