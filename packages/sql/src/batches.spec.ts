import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { batchReadings, readingsStored, wideReadings, wideRow } from "#test/batches.ts";
import { meterReadings } from "#test/batchModels.ts";

wideReadings.it(
	"1,001 rows of 71 columns are stored in order, although one statement cannot carry them",
	[],
	function* ({ insertWideRows, storedWideRow }) {
		expect(yield* insertWideRows(1001)).toStrictEqual(Array.from({ length: 1001 }, (_, id) => id));
		expect(yield* storedWideRow(1000)).toStrictEqual(wideRow(1000));
	},
);

batchReadings.it(
	"an import adds only new readings, fills a note it does not have, and can replace the amounts",
	[readingsStored([{ amount: 52, label: "original", source: "meter-0" }])],
	function* ({ storedReadings, upsertNote, writeBatch }) {
		yield* outcomes([
			["nothing to import", () => writeBatch("insertMany", []), []],
			[
				"insertManyOrIgnore",
				() =>
					writeBatch("insertManyOrIgnore", [
						{ amount: 1, label: "new", source: "meter-1" },
						{ amount: 99, label: "new", source: "meter-0" },
						{ amount: 2, label: "new", note: null, source: "meter-2" },
					]),
				["meter-1: 1 new, default note", "meter-2: 2 new, null"],
			],
			[
				"upsertMany",
				() =>
					writeBatch("upsertMany", [
						{ amount: 3, label: "again", source: "meter-3" },
						{ amount: 60, label: "again", source: "meter-0" },
					]),
				["inserted meter-3: 3 again, default note", "updated meter-0: 60 original, default note"],
			],
			[
				"an upsert of a note the reading does not bring",
				() => upsertNote({ amount: 60, label: "again", source: "meter-0" }),
				"failed with a schema error",
			],
			[
				"readings",
				() => storedReadings(),
				["meter-0: 60 original, default note", "meter-1: 1 new, default note", "meter-2: 2 new, null", "meter-3: 3 again, default note"],
			],
		]);
	},
);

batchReadings.it("one bad row undoes the whole batch, the 1,000 rows before it too", [], function* ({ storedReadings, writeBatch }) {
	const readings = [...meterReadings(1000), { amount: -1, label: "invalid", source: "invalid" }];
	const failed = "failed with a constraint violation (SQLSTATE 23514)";
	yield* outcomes([
		["insertMany", () => writeBatch("insertMany", readings), failed],
		["insertManyOrIgnore", () => writeBatch("insertManyOrIgnore", readings), failed],
		["upsertMany", () => writeBatch("upsertMany", readings), failed],
		["readings", () => storedReadings(), []],
	]);
});
