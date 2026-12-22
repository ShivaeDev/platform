import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { changeKeys, readersOf } from "#test/changeKeys.ts";

const LIST_READERS = ["1001 records", "list 1", "owner alice", "the table"];

changeKeys.it(
	"a saved record wakes the readers of its list, its owner and itself after it commits, and nobody else",
	[readersOf("list 0", "list 2", "owner alice", "owner bob", "record 1", "record 2")],
	function* ({ insertRecord, inTransaction, woken }) {
		yield* inTransaction(function* () {
			yield* insertRecord(0, "alice");
			expect(yield* woken()).toStrictEqual([]);
		});

		expect((yield* woken()).toSorted()).toStrictEqual(["list 0", "owner alice", "record 1"]);
	},
);

changeKeys.it("a new record is announced to its list, its owner and the table, whichever way it is saved", [], function* ({ announcedBy }) {
	const inserts = ["insert", "insertVoid", "insertMany", "insertOrIgnore", "versionedInsertVoid", "versionedInsertOrIgnore"] as const;

	yield* outcomes(inserts.map((write) => [write, () => announcedBy(write), ["a new record", "list 2", "owner bob", "the table"]]));
});

changeKeys.it("a record that changes hands is announced where it was and where it is now", [], function* ({ announcedBy }) {
	const moves = [
		"update",
		"updateVoid",
		"upsert",
		"upsertMany",
		"conditionalUpsert",
		"conditionalUpsertMany",
		"versionedUpdate",
		"versionedUpdateVoid",
	] as const;

	yield* outcomes([
		...moves.map((write) => [write, () => announcedBy(write), ["list 1", "list 2", "owner alice", "owner bob", "the record", "the table"]] as const),
		["a record that leaves its list", () => announcedBy("clearList"), ["list 1", "owner alice", "the record", "the table"]],
		["delete", () => announcedBy("delete"), ["list 1", "owner alice", "the record", "the table"]],
		["versioned delete", () => announcedBy("versionedDelete"), ["list 1", "owner alice", "the record", "the table"]],
	]);
});

changeKeys.it("a write that changes nothing is not announced", [], function* ({ announcedBy }) {
	yield* outcomes([
		["insertOrIgnore of a taken slug", () => announcedBy("insertOrIgnoreTaken"), []],
		["insertManyOrIgnore of a taken slug", () => announcedBy("insertManyOrIgnoreTaken"), []],
		["an upsert whose condition does not hold", () => announcedBy("unmatchedUpsert"), []],
		["the delete of a missing record", () => announcedBy("deleteMissing"), []],
	]);
});

changeKeys.it("1,001 records take two statements and are all announced", [], function* ({ announcedByMany }) {
	yield* outcomes([
		["insertMany", () => announcedByMany("insertMany", 1001), LIST_READERS],
		["insertManyOrIgnore with one new record", () => announcedByMany("insertManyOrIgnore", 1002), ["1 records", ...LIST_READERS.slice(1)]],
		["upsertMany", () => announcedByMany("upsertMany", 1001), LIST_READERS],
		["delete by a filter", () => announcedByMany("deleteWhere", 1002), ["1002 records", ...LIST_READERS.slice(1)]],
	]);
});
