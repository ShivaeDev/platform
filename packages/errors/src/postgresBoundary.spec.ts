import { Effect } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { postgresBoundary, shoppingLockedElsewhere } from "#test/postgresBoundary.ts";

postgresBoundary.it(
	"a rename that hits its lock timeout answers ServiceUnavailable, with one warning that names the SqlError and no unexpected report",
	[shoppingLockedElsewhere()],
	function* ({ answer, loggedWarnings, recordedReports, renameShopping }) {
		yield* renameShopping("Groceries");

		yield* outcomes([
			["answer", () => answer(), { _tag: "ServiceUnavailable", message: "The service is unavailable. Try again later." }],
			["warnings", () => loggedWarnings(), [{ failures: ["SqlError"], message: "RPC infrastructure failure" }]],
			["unexpected reports", () => recordedReports(), []],
		]);
	},
);

postgresBoundary.it(
	"a rename to a taken title that nothing maps answers the internal rejection and reports the unique violation",
	[],
	function* ({ answer, recordedReports, renameShopping }) {
		yield* renameShopping("Errands");

		yield* outcomes([
			["answer", () => answer(), { _tag: "InternalServerError" }],
			[
				"unexpected reports",
				() => recordedReports(),
				[{ failures: [expect.objectContaining({ reason: expect.objectContaining({ _tag: "UniqueViolation" }) })] }],
			],
		]);
	},
);

postgresBoundary.it("a rename to a taken title answers the Conflict its RPC declares", [], function* ({ answer, renameShoppingOrConflict }) {
	yield* renameShoppingOrConflict("Errands");

	expect(yield* answer()).toStrictEqual({ _tag: "Conflict", field: "title", message: "Title is taken" });
});

postgresBoundary.it("a PostgreSQL error reaches diagnostics without the value it quotes", [], function* ({ diagnosedFailure }) {
	for (const [statement, secret] of [
		["a date in the wrong pattern", "qqqq"],
		["a number too large", "98765432109"],
		["an impossible date", "2026-13-45"],
		["text read as an array", "hidden-array-value"],
		["text with a line break and quotes cast to a number", "hidden"],
	] as const) {
		const diagnosed = yield* diagnosedFailure(statement);

		yield* outcomes([
			[`${statement}: names the failure`, () => Effect.succeed(diagnosed.includes("SqlError")), true],
			[`${statement}: shows its value`, () => Effect.succeed(diagnosed.includes(secret)), false],
		]);
	}
});
