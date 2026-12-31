import * as NodeCrypto from "@effect/platform-node/NodeCrypto";
import type { TestContext } from "@effect/vitest";
import * as SecureRandom from "effect/crypto/SecureRandom";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Random from "effect/Random";
import { announce } from "@shivaedev/test/adapters/announce.ts";
import { makeEffectIt } from "@shivaedev/test/adapters/makeEffectIt.ts";
import type { EffectTest, RunRequirement } from "@shivaedev/test/types.ts";
import { explainYields } from "#server/adapters/explainYields.ts";
import type { LooseDefinition, LooseTrait } from "#server/adapters/seed.ts";
import { start } from "#server/adapters/start.ts";
import { guardConsoleErrors } from "#server/consoleErrorGuard.ts";
import { freshDocument, inDom } from "#server/domDocument.ts";
import { failOnAtomFinalizerLog } from "#server/failOnAtomFinalizerLog.ts";
import { genreOf } from "#server/genreOf.ts";
import { type AnyEffect, hooked } from "#server/hooked.ts";
import { forgetLoggedErrors } from "#server/loggedErrors.ts";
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
	return function* story(context: TestContext) {
		return yield* start(definition, given, context, (told, stepBegins) =>
			hooked(() => {
				const running = body?.(told, context);
				return running === undefined ? undefined : explainYields(running, stepBegins);
			}),
		);
	};
}

function declaring(definition: LooseDefinition, genre: string, declare: EffectTest<unknown>): LooseTest {
	return (name, given, body, options) => declare(`${genre}: ${name}`, storyOf(definition, given, body), options);
}

export function storyIt(definition: LooseDefinition): LooseIt {
	const genre = genreOf(definition.name);
	const { effectApp } = makeEffectIt({
		around: (effect) =>
			Effect.gen(function* () {
				yield* forgetLoggedErrors;
				yield* failOnAtomFinalizerLog;
				yield* freshDocument;
				// Registered first, this runs after the kit's own finalizers, so the next story or test file loads against a fresh window.
				yield* Effect.addFinalizer(() => freshDocument);
				yield* routeOutbound({});
				const story = definition.around?.(effect) ?? effect;
				return yield* inDom() ? guardConsoleErrors(story) : story;
			}).pipe(Effect.provide(storyCrypto(0)), withWatchedClock),
		clock: definition.clock,
		layer: definition.layer ?? Layer.empty,
	});
	const runs = kitRuns(definition.runIf);
	const notice = skipNotice(definition.name, definition.runIf);
	const announced = { done: false };
	function register(declare: EffectTest<unknown>): LooseTest {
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
