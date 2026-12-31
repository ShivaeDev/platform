import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { allRows } from "#allRows.ts";
import { BY_ID } from "#test/Generated.ts";
import { attempt } from "#test/outcome.ts";
import { fourPayments, LedgerEntry, queries, threeSamples } from "#test/queries.ts";
import { unchecked } from "#test/unchecked.ts";
import { tupleIn } from "#tupleIn.ts";

queries.it("a delete by condition removes and announces exactly the rows that match", [threeSamples], function* ({ announced, ledger, samples }) {
	yield* ledger.insertMany([
		{ account: "a", sequence: 1n },
		{ account: "a", sequence: 2n },
		{ account: "b", sequence: 1n },
		{ account: "c", sequence: 1n },
	]);
	yield* announced();
	const pairs = [["a", 2n] as const, ["b", 2n] as const];

	yield* samples.delete({ id: { in: [] } });
	yield* samples.delete({ id: { in: [1, 2, 99] }, values: [10] });
	yield* ledger.delete(tupleIn(LedgerEntry, ["account", "sequence"], pairs, { account: "text", sequence: "int8" }));
	yield* ledger.delete({ account: "c" });

	yield* outcomes([
		["announced", () => announced(), ["samples", "samples:1", "ledger", 'ledger:["a","2"]', "ledger", 'ledger:["c","1"]']],
		["samples", () => samples.findMany({ orderBy: BY_ID }), [{ id: 2 }, { id: 3 }]],
		["ledger", () => ledger.findMany({ orderBy: { direction: "asc", field: "account" } }), [{ account: "a", sequence: 1n }, { account: "b" }]],
	]);
});

const REFUSED = "failed with schema error: A delete filter needs at least one defined entry; pass allRows to delete every row";

queries.it(
	"a delete whose conditions are all missing is refused, and only allRows empties the table",
	[fourPayments],
	function* ({ payments: { count, delete: remove } }) {
		yield* outcomes([
			["no condition", () => attempt(unchecked(remove)({})), REFUSED],
			["an undefined condition", () => attempt(unchecked(remove)({ note: undefined })), REFUSED],
			["two undefined conditions", () => attempt(unchecked(remove)({ note: undefined, sequence: undefined })), REFUSED],
			["payments afterwards", () => count({}), 4],
			["allRows", () => remove(allRows), undefined],
			["payments after allRows", () => count({}), 0],
		]);
	},
);
