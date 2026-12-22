import { failureHonesty } from "#rules/effect/failureHonesty.ts";
import { ruleCases } from "#test/ruleCases.ts";
import { assertThat } from "#testing/assertThat.ts";

const repository = ruleCases.repository();

const INTERPOLATED = ["Effect.succeed(`failed with ${", "failureOf(error)}`)"].join("");

const TRANSLATIONS = [
	'import { Effect } from "effect";',
	"declare const work: Effect.Effect<string, Error>;",
	"const failureOf = (error: unknown) => String(error);",
	"export const direct = Effect.catch(work, (error) => Effect.succeed(failureOf(error)));",
	`export const piped = work.pipe(Effect.catch((error) => ${INTERPOLATED}));`,
	'export const tagged = work.pipe(Effect.catch((error) => Effect.succeed(error.name === "Unavailable" ? "unavailable" : "refused")));',
	"export const wrapped = work.pipe(Effect.catch((error) => (Effect.succeed(failureOf(error)))));",
].join("\n");

ruleCases.it(
	"effect/failure-honesty accepts a test-support catch whose handler derives its value from the caught error",
	[repository.has({ content: TRANSLATIONS, path: "packages/kit/src/test-support/readouts.ts" })],
	function* ({ check }) {
		yield* assertThat(yield* check(failureHonesty), (actual) => actual.toEqual([]));
	},
);

ruleCases.it(
	"effect/failure-honesty reports the same translation outside test-support",
	[repository.has({ content: TRANSLATIONS, path: "packages/kit/src/readouts.ts" })],
	function* ({ check, locations }) {
		yield* check(failureHonesty);

		yield* assertThat(yield* locations(), (actual) => actual.toEqual([4, 5, 6, 7].map((line) => `packages/kit/src/readouts.ts:${line}`)));
	},
);

ruleCases.it(
	"effect/failure-honesty reports a test-support catch that ignores its error on any branch, catches the whole cause or translates through a named handler",
	[
		repository.has({
			content: [
				'import { Effect } from "effect";',
				"declare const work: Effect.Effect<string, Error>;",
				'export const ignores = work.pipe(Effect.catch(() => Effect.succeed("connection failed")));',
				'export const unused = work.pipe(Effect.catch((error) => Effect.succeed("unrecognized failure")));',
				'export const branch = work.pipe(Effect.catch((error) => error.name === "A" ? Effect.succeed(error.name) : Effect.succeed("other")));',
				"export const cause = work.pipe(Effect.catchCause((failure) => Effect.succeed(String(failure))));",
				"const translate = (error: unknown) => Effect.succeed(String(error)); export const named = work.pipe(Effect.catch(translate));",
			].join("\n"),
			path: "packages/kit/src/test-support/readouts.ts",
		}),
	],
	function* ({ check, locations }) {
		yield* check(failureHonesty);

		yield* assertThat(yield* locations(), (actual) =>
			actual.toEqual([3, 4, 5, 6, 7].map((line) => `packages/kit/src/test-support/readouts.ts:${line}`)),
		);
	},
);
