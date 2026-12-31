import { Context, Effect, Layer } from "effect";
import { expectTypeOf } from "vitest";
import { makeEffectIt } from "#server/runner/adapters/makeEffectIt.ts";

class Token extends Context.Service<Token, string>()("@shivaedev/test-story/types/Token") {}

const { effectApp } = makeEffectIt({ around: (effect) => effect, layer: Layer.succeed(Token, "typed") });

effectApp(
	"gives a body its test's context, the Layer's services and a clock of its own",
	function* ({ task }) {
		expectTypeOf(task.name).toEqualTypeOf<string>();
		expectTypeOf(yield* Token).toEqualTypeOf<string>();
	},
	{ clock: "test" },
);

effectApp("gives a body that is an Effect the same", ({ task }) => {
	expectTypeOf(task.name).toEqualTypeOf<string>();
	return Effect.service(Token);
});

const scoped = makeEffectIt({
	around: (effect) =>
		Effect.gen(function* () {
			yield* Effect.addFinalizer(() => Effect.void);
			return yield* effect;
		}),
	layer: Layer.empty,
});

scoped.effectApp("accepts scoped bodies", function* () {
	yield* Effect.addFinalizer(() => Effect.void);
});

// @ts-expect-error A Layer that provides nothing provides no Token.
scoped.effectApp("refuses a service the empty Layer does not provide", function* () {
	return yield* Token;
});

// @ts-expect-error Neither does a body that is an Effect get one.
scoped.effectApp("refuses missing services in an Effect-returning body", () => Effect.service(Token));

makeEffectIt({
	// @ts-expect-error Scope cannot satisfy an unrelated wrapper requirement.
	around: (effect) => Effect.flatMap(Token, () => effect),
	layer: Layer.empty,
});

scoped.effectApp.runIf({ configured: true, requirement: "set TEST_URL to run it" })("keeps the context type behind a requirement", ({ task }) => {
	expectTypeOf(task.name).toEqualTypeOf<string>();
	return Effect.void;
});

// @ts-expect-error A skipped test names what it needs, so runIf takes a requirement, never a bare boolean.
scoped.effectApp.runIf(true)("rejects a bare boolean condition", () => Effect.void);
