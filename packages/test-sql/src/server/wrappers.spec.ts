import { Effect } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { poolOccupied, wrappers } from "#test/wrappers.ts";

wrappers.it("a rollback test that fails or dies keeps its own failure and leaves no write", [], function* ({ items, rollbackTestThat }) {
	yield* outcomes([
		["a test that fails", () => rollbackTestThat("fails"), "failed with rejected"],
		["a test that dies", () => rollbackTestThat("dies"), "died with assertion failed"],
		["items afterwards", () => items(), ["seed"]],
	]);
});

wrappers.it(
	"a nested transaction that fails keeps what the rollback test wrote before it",
	[],
	function* ({ inRollbackTest, items, nestedTransactionFails, writeItem }) {
		const kept = yield* inRollbackTest(
			Effect.gen(function* () {
				yield* writeItem("outer");
				yield* nestedTransactionFails("nested");
				return yield* items();
			}),
		);

		expect(kept).toStrictEqual(["outer"]);
	},
);

wrappers.it(
	"a rollback test that waits for a connection of a busy pool ends at once when it is interrupted",
	[poolOccupied],
	function* ({ interruptRollbackTest, rollbackTestIsWaiting, startRollbackTest }) {
		yield* startRollbackTest();

		yield* outcomes([
			["the rollback test waits", () => rollbackTestIsWaiting(), true],
			["interrupting it", () => interruptRollbackTest(), "interrupted"],
		]);
	},
);

wrappers.it(
	"an isolated block that fails or dies keeps its own failure, and its database is dropped",
	[],
	function* ({ blockDatabase, isolatedBlockThat }) {
		yield* outcomes([
			["a block that fails", () => isolatedBlockThat("fails"), "failed with rejected"],
			["its database", () => blockDatabase(), "dropped"],
			["a block that dies", () => isolatedBlockThat("dies"), "died with assertion failed"],
			["its database", () => blockDatabase(), "dropped"],
		]);
	},
);

wrappers.it(
	"a busy clone holds two connections, and no administration session stays open",
	[],
	function* ({ administrationSessions, connectionsOfBusyClone }) {
		yield* outcomes([
			["connections of the clone", () => connectionsOfBusyClone(), 2],
			["administration sessions", () => administrationSessions(), 0],
		]);
	},
);
