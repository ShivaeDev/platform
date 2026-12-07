import type { TestContext } from "@effect/vitest";
import type { Effect, Layer, Scope } from "effect";
import type { LooseDefinition } from "#server/adapters/seed.ts";
import { compose } from "#server/compose.ts";
import { type ComposedKit, type Composition, type KitDefinition, type KitList, kitDefinition } from "#server/compositionTypes.ts";
import { type AnyEffect, type EffectHook, type ErrorOf, type Hook, type HookValue, hooked, type ServicesOf } from "#server/hooked.ts";
import type { AfterResults, AfterServices, InferredDefinition } from "#server/hookInference.ts";
import { type StoryCrypto, storyIt } from "#server/storyIt.ts";
import type { StoryClock, StoryTestOptions } from "#server/storyOptions.ts";
import { type Parts, trait, traits } from "#server/traits.ts";

export type Trait<TEngine, TStage extends string, R = never> = Parts<TStage, (engine: TEngine) => Effect.Effect<void, unknown, R>>;

type TraitServices<TTrait> = TTrait extends Parts<string, (engine: never) => Effect.Effect<void, unknown, infer R>> ? R : never;

type Needs<TProvided> = Effect.Effect<unknown, unknown, TProvided>;

export interface RunUntilOptions {
	readonly maxSteps?: number | undefined;
}

export interface Story<TEngine, TRun extends AnyEffect = never, TStage extends string = never, TVerbs = object> {
	readonly apply: <R = never>(given: readonly Trait<TEngine, TStage, R>[]) => Effect.Effect<void, unknown, R>;
	readonly engine: TEngine;
	readonly lines: readonly string[];
	readonly restart: <R = never>(
		given: readonly Trait<TEngine, TStage, R>[],
	) => Effect.Effect<Told<TEngine, TVerbs, TRun, TStage>, unknown, R | Scope.Scope>;
	readonly runUntil: <TUntil extends AnyEffect = never>(
		until: Hook<[engine: TEngine], TUntil, boolean>,
		options?: RunUntilOptions,
	) => Effect.Effect<void, ErrorOf<TRun> | ErrorOf<TUntil>, ServicesOf<TRun> | ServicesOf<TUntil>>;
	readonly tell: (line: string) => void;
}

export interface RunHooks<TEngine, TStep extends AnyEffect, TFailed extends AnyEffect, TDiagnose extends AnyEffect> {
	readonly diagnose?: Hook<[engine: TEngine], TDiagnose, string>;
	readonly failed?: Hook<[engine: TEngine], TFailed, string | undefined>;
	readonly maxSteps: number;
	readonly step: Hook<[engine: TEngine, tell: (line: string) => void], TStep, void>;
}

export interface StoryKitDefinition<
	TEngine,
	TStage extends string,
	TVerbs,
	TProvided,
	TCreate extends AnyEffect,
	TAfter extends { readonly [TKey in TStage]?: AnyEffect },
	TStep extends AnyEffect,
	TFailed extends AnyEffect,
	TDiagnose extends AnyEffect,
> {
	readonly after?: { readonly [TKey in keyof TAfter]: EffectHook<[engine: TEngine], TAfter[TKey] & AnyEffect, unknown> };
	readonly around?: <A, E, R>(effect: Effect.Effect<A, E, R>) => Effect.Effect<A, unknown, R | NoInfer<TProvided> | StoryCrypto | Scope.Scope>;
	readonly clock?: StoryClock;
	readonly create: EffectHook<[], TCreate, TEngine>;
	readonly inspect?: (engine: TEngine) => unknown;
	readonly layer?: Layer.Layer<TProvided, unknown, never>;
	readonly name: string;
	readonly outbound?: Readonly<Record<string, string>>;
	readonly outboundPassthrough?: boolean;
	readonly run?: RunHooks<TEngine, TStep, TFailed, TDiagnose>;
	readonly runIf?: NonNullable<LooseDefinition["runIf"]>;
	readonly stages: readonly TStage[];
	readonly verbs: (engine: TEngine, story: Story<TEngine, TStep | TFailed | TDiagnose, TStage>) => TVerbs;
}

export type Told<TEngine, TVerbs, TRun extends AnyEffect, TStage extends string = never> = TVerbs & {
	readonly story: Story<TEngine, TRun, TStage, TVerbs>;
};

export type StoryBody<TEngine, TVerbs, TRun extends AnyEffect, TEffect extends AnyEffect, TStage extends string = never> = (
	told: Told<TEngine, TVerbs, TRun, TStage>,
	context: TestContext,
) => Generator<TEffect, unknown, never> | undefined;

export type StoryTest<TEngine, TStage extends string, TVerbs, TRun extends AnyEffect, TProvided> = <
	TEffect extends Needs<TProvided | StoryCrypto | Scope.Scope> = never,
>(
	name: string,
	given: readonly Trait<TEngine, TStage, TProvided | StoryCrypto | Scope.Scope>[],
	body?: StoryBody<TEngine, TVerbs, TRun, TEffect, TStage>,
	options?: number | StoryTestOptions,
) => void;

export interface StoryIt<TEngine, TStage extends string, TVerbs, TRun extends AnyEffect, TProvided>
	extends StoryTest<TEngine, TStage, TVerbs, TRun, TProvided> {
	readonly fails: StoryTest<TEngine, TStage, TVerbs, TRun, TProvided>;
	readonly only: StoryTest<TEngine, TStage, TVerbs, TRun, TProvided>;
	readonly runIf: (requirement: NonNullable<LooseDefinition["runIf"]>) => StoryTest<TEngine, TStage, TVerbs, TRun, TProvided>;
	readonly skip: StoryTest<TEngine, TStage, TVerbs, TRun, TProvided>;
	readonly skipIf: (condition: unknown) => StoryTest<TEngine, TStage, TVerbs, TRun, TProvided>;
}

export interface StoryKit<TEngine, TStage extends string, TVerbs, TRun extends AnyEffect, TProvided> {
	readonly it: StoryIt<TEngine, TStage, TVerbs, TRun, TProvided>;
	readonly trait: {
		<TEffect extends AnyEffect = never>(
			stage: TStage,
			line: string,
			apply: Hook<[engine: TEngine], TEffect, void>,
		): Trait<TEngine, TStage, ServicesOf<TEffect>>;
		<E, R>(stage: TStage, line: string, apply: (engine: TEngine) => Effect.Effect<void, E, R>): Trait<TEngine, TStage, R>;
	};
	readonly traits: <const TGiven extends readonly Trait<TEngine, TStage, unknown>[]>(
		...given: TGiven
	) => Trait<TEngine, TStage, TraitServices<TGiven[number]>>;
	readonly [kitDefinition]: KitDefinition<TEngine, TStage, TVerbs, TRun, TProvided>;
}

export function storyKit<
	TCreate extends () => unknown,
	const TStage extends string = never,
	TVerbs extends object = object,
	TProvided = never,
	TAfter extends AfterResults<TStage> = Record<never, never>,
	TStep extends AnyEffect = never,
	TFailed extends AnyEffect = never,
	TDiagnose extends AnyEffect = never,
	TInspect extends (engine: HookValue<ReturnType<TCreate>>) => unknown = (engine: HookValue<ReturnType<TCreate>>) => unknown,
>(
	definition: InferredDefinition<TCreate, TStage, TVerbs, TProvided, TAfter, TStep, TFailed, TDiagnose, TInspect>,
): StoryKit<HookValue<ReturnType<TCreate>>, TStage, TVerbs, TStep | TFailed | TDiagnose, TProvided | AfterServices<TAfter>>;
export function storyKit<const TKits extends KitList>(definition: Composition<TKits>): ComposedKit<TKits>;
// TypeScript reports the last overload's error, so it must check both definition shapes.
export function storyKit<
	TCreate extends () => unknown,
	const TStage extends string = never,
	TVerbs extends object = object,
	TProvided = never,
	TAfter extends AfterResults<TStage> = Record<never, never>,
	TStep extends AnyEffect = never,
	TFailed extends AnyEffect = never,
	TDiagnose extends AnyEffect = never,
	TInspect extends (engine: HookValue<ReturnType<TCreate>>) => unknown = (engine: HookValue<ReturnType<TCreate>>) => unknown,
	const TKits extends KitList = KitList,
>(
	definition: InferredDefinition<TCreate, TStage, TVerbs, TProvided, TAfter, TStep, TFailed, TDiagnose, TInspect> | Composition<TKits>,
): StoryKit<HookValue<ReturnType<TCreate>>, TStage, TVerbs, TStep | TFailed | TDiagnose, TProvided | AfterServices<TAfter>> | ComposedKit<TKits>;
export function storyKit(input: LooseDefinition | Composition<KitList>): unknown {
	const definition = "extends" in input ? compose(input.name, input.extends) : input;
	return {
		[kitDefinition]: definition,
		it: storyIt(definition),
		trait: (stage: string, line: string, apply: EffectHook<[engine: unknown], AnyEffect, void>) =>
			trait(stage, line, (engine: unknown) => hooked(() => apply(engine))),
		traits,
	};
}
