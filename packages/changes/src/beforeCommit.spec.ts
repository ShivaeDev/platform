import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { change } from "#test/fakeDatabase.ts";
import { callbacksReadNote, changes, hookFails, hookRecords, hookWritesRow } from "#test/kit.ts";

changes.it(
	"the hook runs once, at the outer transaction's commit, with ada's change and bob's committed savepoint and without cyd's rolled-back one",
	[hookRecords()],
	function* ({ inTransaction, write, rollback, hookCalls }) {
		yield* inTransaction(function* () {
			yield* write("ada's order", change("ada"));
			yield* inTransaction(write("bob's order", change("bob"), change("ada")));
			yield* inTransaction(function* () {
				yield* write("cyd's order", change("cyd"));
				yield* rollback();
			});
			expect(yield* hookCalls()).toStrictEqual([]);
		});

		expect(yield* hookCalls()).toStrictEqual(["the configured hook sees ada:orders, bob:orders"]);
	},
);

changes.it(
	"a hook that fails rolls ada's order back, ends the transaction with the hook's failure and publishes nothing",
	[hookFails("notify failed")],
	function* ({ saveOrder, orderEnding, committedRows, published }) {
		yield* saveOrder("ada");

		yield* outcomes([
			["committed rows", () => committedRows(), []],
			["how the transaction ended", () => orderEnding(), "notify failed"],
			["published changes", () => published(), []],
		]);
	},
);

changes.it("a transaction that records nothing does not run the hook", [hookRecords()], function* ({ inTransaction, write, hookCalls }) {
	yield* inTransaction(write("ada's order"));

	expect(yield* hookCalls()).toStrictEqual([]);
});

changes.it("a transaction that rolls back does not run the hook", [hookRecords()], function* ({ inTransaction, write, rollback, hookCalls }) {
	yield* inTransaction(function* () {
		yield* write("ada's order", change("ada"));
		yield* rollback();
	});

	expect(yield* hookCalls()).toStrictEqual([]);
});

changes.it("a write outside any transaction does not run the hook", [hookRecords()], function* ({ write, hookCalls }) {
	yield* write("ada's order", change("ada"));

	expect(yield* hookCalls()).toStrictEqual([]);
});

changes.it(
	"the hook writes through ada's transaction, so its row commits with her order",
	[hookWritesRow()],
	function* ({ saveOrder, committedRows, published }) {
		yield* saveOrder("ada");

		yield* outcomes([
			["committed rows", () => committedRows(), ["ada's order", "the hook's row for ada:orders"]],
			["published changes", () => published(), [["ada:orders"]]],
		]);
	},
);

changes.it(
	"ada's caller context reaches the transaction body, the before-commit hook and the sink",
	[callbacksReadNote()],
	function* ({ withCallerNote, inTransaction, record, noteCaller, callbackNotes }) {
		yield* withCallerNote(
			"ada's request",
			inTransaction(function* () {
				yield* noteCaller();
				yield* record(change("ada"));
			}),
		);

		expect(yield* callbackNotes()).toStrictEqual(["body: ada's request", "hook: ada's request", "sink: ada's request"]);
	},
);
