import { Data, Effect } from "effect";
import { it } from "#it.ts";
import { note } from "#test/lifecycleLog.ts";

class BodyFailure extends Data.TaggedError("BodyFailure")<{ readonly message: string }> {}

it.effect("an it.effect body that fails", function* () {
	return yield* new BodyFailure({ message: "the body failed" });
});

it.effect.runIf({ configured: false, requirement: "set TESTER_URL to run it" })("an it.effect body behind an unmet requirement", function* () {
	yield* note("the skipped body ran");
});

it("a plain Vitest test", () => Effect.runSync(note("the plain test ran")));

it.effect.each(["alpha", "beta"])("it.effect.each case %s", function* (item) {
	yield* note(`the body received ${item}`);
});
