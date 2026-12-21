import { Effect } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { Conflict, InternalServerError, ServiceUnavailable } from "#taxonomy.ts";
import { postgresBoundary, shoppingLockedElsewhere } from "#test/postgresBoundary.ts";

postgresBoundary.it(
	"a rename that hits its lock timeout answers ServiceUnavailable without an unexpected report",
	[shoppingLockedElsewhere()],
	function* ({ answer, recordedReports, renameShopping }) {
		yield* renameShopping("Groceries");

		yield* outcomes([
			["answer", () => answer(), new ServiceUnavailable({ message: "The service is unavailable. Try again later." })],
			["unexpected reports", () => recordedReports(), []],
		]);
	},
);

postgresBoundary.it(
	"a rename that hits its lock timeout answers ServiceUnavailable in the wording its application provides as BoundaryWording, without an unexpected report",
	[shoppingLockedElsewhere()],
	function* ({ answer, loggedWarnings, recordedReports, renameShoppingWorded }) {
		yield* renameShoppingWorded("Groceries");

		yield* outcomes([
			["answer", () => answer(), new ServiceUnavailable({ message: "Notes couldn't save just now. Try again in a minute." })],
			[
				"wire",
				() => Effect.map(answer(), (rejection) => JSON.stringify(rejection)),
				'{"_tag":"ServiceUnavailable","message":"Notes couldn\'t save just now. Try again in a minute."}',
			],
			["unexpected reports", () => recordedReports(), []],
			["warnings", () => loggedWarnings(), [{ failures: ["SqlError"], message: "RPC infrastructure failure" }]],
		]);
	},
);

postgresBoundary.it(
	"an outage wording that names a credential reaches the client with the credential redacted",
	[shoppingLockedElsewhere()],
	function* ({ answer, renameShoppingWordedWithSecret }) {
		yield* renameShoppingWordedWithSecret("Groceries");

		expect(JSON.stringify(yield* answer())).toBe('{"_tag":"ServiceUnavailable","message":"Notes couldn\'t reach password=<redacted> just now."}');
	},
);

postgresBoundary.it(
	"a rename to a taken title that nothing maps answers the internal rejection and reports the unique violation",
	[],
	function* ({ answer, recordedReports, renameShopping }) {
		yield* renameShopping("Errands");

		yield* outcomes([
			["answer", () => answer(), expect.any(InternalServerError)],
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

	expect(yield* answer()).toStrictEqual(new Conflict({ field: "title", message: "Title is taken" }));
});

postgresBoundary.it(
	"a rename that hits its lock timeout logs one infrastructure warning naming the SqlError",
	[shoppingLockedElsewhere()],
	function* ({ loggedWarnings, renameShopping }) {
		yield* renameShopping("Groceries");

		expect(yield* loggedWarnings()).toStrictEqual([{ failures: ["SqlError"], message: "RPC infrastructure failure" }]);
	},
);

postgresBoundary.it(
	"a ServiceUnavailable the operation declares and raises itself arrives as itself and logs no infrastructure warning",
	[],
	function* ({ answer, loggedWarnings, renameShoppingDuringMaintenance }) {
		yield* renameShoppingDuringMaintenance("Groceries");

		yield* outcomes([
			["answer", () => answer(), new ServiceUnavailable({ message: "Notes are read-only during maintenance" })],
			["warnings", () => loggedWarnings(), []],
		]);
	},
);

for (const [statement, secrets] of [
	["a date in the wrong pattern", ["qqqq"]],
	["a number too large", ["98765432109"]],
	["an impossible date", ["2026-13-45"]],
	["text cast to a number", ["alice@example.com"]],
	["text read as an array", ["hidden-array-value"]],
	["text with a line break and quotes cast to a number", ["hidden"]],
] as const) {
	postgresBoundary.it(`a PostgreSQL error for ${statement} reaches diagnostics without the value it quotes`, [], function* ({ diagnosedFailure }) {
		const diagnosed = yield* diagnosedFailure(statement);

		yield* outcomes([
			["names the failure", () => Effect.succeed(/SqlError/u.test(diagnosed)), true],
			["quoted values", () => Effect.succeed(secrets.filter((value) => diagnosed.includes(value))), []],
		]);
	});
}
