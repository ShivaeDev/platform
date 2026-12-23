import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { invoices, linesExist } from "#test/invoices.ts";
import { fourPayments, queries, queryTables } from "#test/queries.ts";
import { LedgerEntry } from "#test/queryModels.ts";
import { tupleIn } from "#tupleIn.ts";

invoices.it(
	"an edit or a delete touches only the invoice line it names",
	[linesExist({ Consulting: { amount: 52 }, Hosting: { amount: 57, note: "annual" }, Travel: { amount: 20 }, Typo: { amount: 1 } })],
	function* ({ deleteLine, lines, storedAmounts, updateLine, updateLineVoid }) {
		yield* updateLine("Consulting", { amount: 55, name: "Onsite consulting" });
		yield* updateLineVoid("Travel", { amount: 25 });
		yield* deleteLine("Typo");

		yield* outcomes([
			[
				"lines",
				() => lines(),
				[
					{ amount: 55, id: 1, name: "Onsite consulting", note: null },
					{ amount: 57, id: 2, name: "Hosting", note: "annual" },
					{ amount: 25, id: 3, name: "Travel", note: null },
				],
			],
			["amounts as PostgreSQL stores them", () => storedAmounts(), ["55", "57", "25"]],
		]);
	},
);

invoices.it(
	"a field whose codec needs a service uses the caller's service to write, filter and read",
	[],
	function* ({ insertLabel, labelsNamed, storedLabelNames }) {
		yield* insertLabel("Consulting");

		yield* outcomes([
			["labels found by name", () => labelsNamed("Consulting"), [{ name: "Consulting" }]],
			["stored text", () => storedLabelNames(), ["db:Consulting"]],
		]);
	},
);

queries.it(
	"a delete by condition removes and announces exactly the rows that match",
	[queryTables("samples", "ledger")],
	function* ({ announced, deleteLedgerEntries, deleteSamples, ledgerEntries, samples, saveLedgerEntries, saveSamples, watch }) {
		yield* saveSamples([
			{ id: 1, values: [10] },
			{ id: 2, values: [20] },
			{ id: 3, values: [10] },
		]);
		yield* saveLedgerEntries([
			{ account: "a", amount: "10", sequence: 1n },
			{ account: "a", amount: "20", sequence: 2n },
			{ account: "b", amount: "30", sequence: 1n },
			{ account: "c", amount: "40", sequence: 1n },
			{ account: "c", amount: "50", sequence: 2n },
		]);
		yield* watch("samples", "samples:1", "samples:2", "samples:3", "samples:99", 'ledger:["a","1"]', 'ledger:["a","2"]', 'ledger:["b","1"]');

		yield* deleteSamples({ id: { in: [] } });
		yield* deleteSamples({ id: { in: [1, 2, 99] }, values: [10] });
		const pairs = [["a", 2n] as const, ["b", 2n] as const];
		yield* deleteLedgerEntries(tupleIn(LedgerEntry, ["account", "sequence"], pairs, { account: "text", sequence: "int8" }));
		yield* deleteLedgerEntries({ account: "c" });

		yield* outcomes([
			["announced", () => announced(), ["samples", "samples:1", 'ledger:["a","2"]']],
			["samples", () => samples(), [{ id: 2 }, { id: 3 }]],
			[
				"ledger",
				() => ledgerEntries(),
				[
					{ account: "a", sequence: 1n },
					{ account: "b", sequence: 1n },
				],
			],
		]);
	},
);

const REFUSED = "failed with a schema error: A delete filter needs at least one defined entry; pass allRows to delete every row";

queries.it(
	"a delete whose conditions are all missing is refused, and only allRows empties the table",
	[queryTables("payments"), fourPayments()],
	function* ({ deleteEveryPayment, deleteUnknownPayments, notesOfPayments, purgeUnknownPayments }) {
		yield* outcomes([
			["no condition", () => deleteUnknownPayments({}), REFUSED],
			["an undefined condition", () => deleteUnknownPayments({ note: undefined }), REFUSED],
			["two undefined conditions", () => deleteUnknownPayments({ note: undefined, sequence: undefined }), REFUSED],
			["a purge without a condition", () => purgeUnknownPayments({}), REFUSED],
			["a purge with an undefined condition", () => purgeUnknownPayments({ note: undefined }), REFUSED],
			["payments afterwards", () => notesOfPayments({}), ["Rent", "Rental", "", null]],
		]);

		yield* deleteEveryPayment();

		yield* outcomes([["payments after allRows", () => notesOfPayments({}), []]]);
	},
);
