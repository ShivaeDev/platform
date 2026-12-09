import * as NodeCrypto from "@effect/platform-node/NodeCrypto";
import type { TestContext } from "@effect/vitest";
import * as SecureRandom from "effect/crypto/SecureRandom";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Random from "effect/Random";
import { announce } from "@shivaedev/test/adapters/announce.ts";
import { makeEffectIt } from "@shivaedev/test/adapters/makeEffectIt.ts";
import type { EffectTest, RunRequirement } from "@shivaedev/test/types.ts";
import { declareGenre } from "#server/adapters/declareGenre.ts";
import type { LooseDefinition, LooseTrait } from "#server/adapters/seed.ts";
import { start } from "#server/adapters/start.ts";
import { freshDocument, inDom } from "#server/domDocument.ts";
import { failOnAtomFinalizerLog } from "#server/failOnAtomFinalizerLog.ts";
import { type Genre, genreOf } from "#server/genre.ts";
import { type AnyEffect, hooked } from "#server/hooked.ts";
import { failOnReactWarnings, ReactWarningGuard } from "#server/reactWarningGuard.ts";
import { routeOutbound } from "#server/routeOutbound.ts";
import { kitRuns, skipNotice } from "#server/runCondition.ts";
import type { StoryTestOptions } from "#server/storyOptions.ts";
import { withWatchedClock } from "#server/withWatchedClock.ts";

export type StoryCrypto = Layer.Success<typeof NodeCrypto.layer>;

const seededRandom = Effect.gen(function* () {
	const random = yield* Random.Random;
	// SecureRandom asks for bytes synchronously, so the generator that draws them from the seeded Random is built as a side effect.
	return yield* Effect.sync(() => SecureRandom.make((size) => Uint8Array.from({ length: size }, () => Math.floor(random.nextDoubleUnsafe() * 256))));
});

function storyCrypto(seed: number): Layer.Layer<StoryCrypto> {
	return Layer.merge(NodeCrypto.layer, Layer.effect(SecureRandom.SecureRandom, Random.withSeed(seededRandom, seed)));
}

type LooseBody = (told: object, context: TestContext) => Generator<AnyEffect, unknown, never> | undefined;

type LooseTest = (name: string, given: readonly LooseTrait[], body?: LooseBody, options?: number | StoryTestOptions) => void;

export interface LooseIt extends LooseTest {
	readonly fails: LooseTest;
	readonly only: LooseTest;
	readonly runIf: (requirement: RunRequirement) => LooseTest;
	readonly skip: LooseTest;
}

function storyOf(definition: LooseDefinition, given: readonly LooseTrait[], body: LooseBody | undefined) {
	return function* story(_harness: unknown, context: TestContext) {
		return yield* start(definition, given, context, (told) => hooked(() => body?.(told, context)));
	};
}

function declaring(definition: LooseDefinition, genre: Genre, declare: EffectTest<unknown, unknown>): LooseTest {
	return (name, given, body, options) => declareGenre(declare, `${genre.title}: ${name}`, storyOf(definition, given, body), options, genre.tag.name);
}

export function storyIt(definition: LooseDefinition): LooseIt {
	const genre = genreOf(definition.name);
	const outbound = definition.outbound ?? (inDom() ? {} : undefined);
	const { effectApp } = makeEffectIt({
		around: (effect) =>
			Effect.gen(function* () {
				yield* failOnAtomFinalizerLog;
				yield* freshDocument;
				// Registered first, this runs after the kit's own finalizers, so the next story or test file loads against a fresh window.
				yield* Effect.addFinalizer(() => freshDocument);
				const guard = inDom() ? yield* failOnReactWarnings : undefined;
				if (outbound !== undefined) {
					yield* routeOutbound(outbound, { passthrough: definition.outboundPassthrough === true });
				}
				return yield* Effect.provideService(definition.around?.(effect) ?? effect, ReactWarningGuard, guard);
			}).pipe(Effect.provide(storyCrypto(0)), withWatchedClock),
		clock: definition.clock,
		layer: definition.layer ?? Layer.empty,
		makeHarness: () => Effect.void,
	});
	const runs = kitRuns(definition.runIf);
	const notice = skipNotice(definition.name, definition.runIf);
	const announced = { done: false };
	function register(declare: EffectTest<unknown, unknown>): LooseTest {
		const test = declaring(definition, genre, runs ? declare : effectApp.skip);
		if (notice === undefined) {
			return test;
		}
		return (name, given, body, options) => {
			if (!announced.done) {
				announced.done = true;
				announce(notice);
			}
			test(name, given, body, options);
		};
	}
	return Object.assign(register(effectApp), {
		fails: register(effectApp.fails),
		only: register(effectApp.only),
		runIf: (requirement: RunRequirement) => register(effectApp.runIf(requirement)),
		skip: register(effectApp.skip),
	});
}
