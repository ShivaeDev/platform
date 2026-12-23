import { Effect } from "effect";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { allRows } from "#allRows.ts";
import { purges, rejectsBatch, rowLocked, storedRows } from "#test/purges.ts";

const REFRESH = ["the table", "all item and bucket readers"];
const everything = { batchSize: 2, maxRows: 100, pause: "1 second", where: allRows } as const;

purges.it(
	"retention removes only old rows, in batches that commit alone and each refresh the screens once",
	[storedRows(28)],
	function* ({ batchTransactions, deletedPerBatch, hints, purge, refreshes, retainedIds }) {
		yield* outcomes([
			["removed", () => purge({ batchSize: 10, maxRows: 100, pause: "1 second", where: { id: { lte: 25 } } }), 25],
			["rows left", () => retainedIds(), [26, 27, 28]],
			["rows per batch", () => deletedPerBatch(), [10, 10, 5]],
			["transactions", () => batchTransactions(), 3],
			["announced", () => hints(), [REFRESH, REFRESH, REFRESH]],
			["refreshes", () => refreshes(), 3],
		]);
	},
);

purges.it("the cap stops a run, and the next run goes on", [storedRows(8)], function* ({ deletedPerBatch, purge, remaining }) {
	yield* outcomes([
		["first run", () => purge({ ...everything, maxRows: 5 }), 5],
		["rows per batch", () => deletedPerBatch(), [2, 2, 1]],
		["rows left", () => remaining(), 3],
		["second run", () => purge({ ...everything, maxRows: 5 }), 3],
	]);
});

purges.it(
	"a batch that fails keeps the batches before it, and the next run can start",
	[storedRows(6), rejectsBatch(2)],
	function* ({ hints, purge, purgeFailure, remaining }) {
		yield* outcomes([
			["failed run", () => purgeFailure(everything), "a constraint violation (SQLSTATE 23514)"],
			["rows left", () => remaining(), 4],
			["announced", () => hints(), [REFRESH]],
			["next run", () => purge(everything), 4],
		]);
	},
);

purges.it(
	"while a purge waits its pause, a second one of the same table skips and one of another table runs",
	[storedRows(4)],
	function* ({ competingPurge, finishPurge, passTime, purge, purgeOtherTable, remaining, startPurge, waitForBatch }) {
		yield* startPurge({ ...everything, maxRows: 3 });

		yield* outcomes([
			["second purge", () => competingPurge(everything), 0],
			["purge of another table", () => purgeOtherTable(everything), 1],
			["rows left before the pause is over", () => Effect.andThen(passTime(999), remaining()), 2],
		]);
		yield* passTime(1);
		yield* waitForBatch();

		yield* outcomes([
			["first purge", () => finishPurge(), 3],
			["a purge afterwards", () => purge(everything), 1],
		]);
	},
);

purges.it(
	"a purge stopped by a restart keeps its batches, and the next one finishes",
	[storedRows(5)],
	function* ({ interruptPurge, purge, remaining, startPurge }) {
		yield* startPurge(everything);
		yield* interruptPurge();

		yield* outcomes([
			["rows left", () => remaining(), 3],
			["next run", () => purge(everything), 3],
		]);
	},
);

purges.it(
	"a row someone is editing is skipped and goes in a later run",
	[storedRows(3), rowLocked(1)],
	function* ({ purge, releaseRowLock, retainedIds }) {
		yield* outcomes([
			["first run", () => purge({ ...everything, batchSize: 3 }), 2],
			["rows left", () => retainedIds(), [1]],
		]);
		yield* releaseRowLock();

		yield* outcomes([
			["next run", () => purge(everything), 1],
			["rows left then", () => retainedIds(), []],
		]);
	},
);

purges.it(
	"a purge that could not commit its batches, has a wrong limit or matches nothing deletes nothing",
	[storedRows(3)],
	function* ({ hints, purge, purgeFailure, retainedIds }) {
		yield* outcomes([
			["inside a native transaction", () => purgeFailure(everything, "native"), "purge unavailable"],
			["inside transact", () => purgeFailure(everything, "transact"), "purge unavailable"],
			["a batch of no rows", () => purgeFailure({ ...everything, batchSize: 0 }), "a schema error at batchSize"],
			["half a row", () => purgeFailure({ ...everything, batchSize: 1.5 }), "a schema error at batchSize"],
			["a negative cap", () => purgeFailure({ ...everything, maxRows: -1 }), "a schema error at maxRows"],
			["a cap of zero", () => purge({ ...everything, maxRows: 0 }), 0],
			["a condition without a match", () => purge({ ...everything, where: { id: { lt: 0 } } }), 0],
			["rows", () => retainedIds(), [1, 2, 3]],
			["announced", () => hints(), []],
		]);
	},
);
