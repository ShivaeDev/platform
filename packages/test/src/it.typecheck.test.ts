import { Context, Data, Effect, Scope } from "effect";
import { expectTypeOf } from "vitest";
import { it } from "#it.ts";

class Missing extends Context.Service<Missing, string>()("@shivaedev/test/types/Missing") {}

class Refused extends Data.TaggedError("Refused")<{ readonly reason: string }> {}

it.effect("infers what each yield produces", function* ({ task }) {
	expectTypeOf(task.name).toEqualTypeOf<string>();
	const count = yield* Effect.succeed(1);
	expectTypeOf(count).toEqualTypeOf<number>();
	const scope = yield* Scope.Scope;
	expectTypeOf(scope).toEqualTypeOf<Scope.Scope>();
});

it.effect("accepts any failure a test body yields", function* () {
	return yield* Effect.fail(new Refused({ reason: "typed" }));
});

it.live("accepts an effect body as well", () => Effect.succeed("done"));

// @ts-expect-error The test supplies no Missing service, so a body that needs it does not type-check.
it.effect("rejects an unmet requirement", function* () {
	return yield* Missing;
});

// @ts-expect-error The live tester supplies no Missing service either.
it.live("rejects an unmet requirement in an effect body", () => Effect.service(Missing));

it.effect.each([{ id: 1 as const }])("keeps the table case type", function* (item) {
	expectTypeOf(item.id).toEqualTypeOf<1>();
	return yield* Effect.void;
});

it.effect.runIf({ configured: true, requirement: "set TEST_URL to run it" })("keeps the context type behind a requirement", function* ({ task }) {
	expectTypeOf(task.name).toEqualTypeOf<string>();
	return yield* Effect.void;
});

// @ts-expect-error A skipped test names what it needs, so runIf takes a requirement, never a bare boolean.
it.effect.runIf(true)("rejects a bare boolean condition", () => Effect.void);

// @ts-expect-error A skip on the environment goes through runIf, which names what is missing.
it.effect.skipIf(true)("rejects skipIf", () => Effect.void);
