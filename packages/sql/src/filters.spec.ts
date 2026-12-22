import { DateTime } from "effect";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { distinctDetails, jsonbFilters } from "#test/jsonbFilters.ts";
import { fourPayments, paymentRows, queries, queryTables, testResults, threeSamples } from "#test/queries.ts";
import { Payment, TestResult } from "#test/queryModels.ts";
import { tupleIn } from "#tupleIn.ts";

const { deposit, rent, rental } = paymentRows;
const pairTypes = { "note": "text", "sequence": "int8" } as const;

queries.it(
	"a filter finds exactly the payments its operator means",
	[queryTables("payments", "samples"), fourPayments(), threeSamples()],
	function* ({ notesOfPayments, notesOfUtcPayments, sampleIds }) {
		yield* outcomes([
			["text", () => notesOfPayments({ note: "Rent" }), ["Rent"]],
			["a decimal beyond Number", () => notesOfPayments({ amount: rental.amount }), ["Rental"]],
			["a bigint beyond Number", () => notesOfPayments({ sequence: rent.sequence }), ["Rent"]],
			["no note", () => notesOfPayments({ note: null }), [null]],
			["any note, the empty one too", () => notesOfPayments({ note: { not: null } }), ["Rent", "Rental", ""]],
			["one of two amounts", () => notesOfPayments({ amount: { in: [rent.amount, deposit.amount] } }), ["Rent", null]],
			["one of no amounts", () => notesOfPayments({ amount: { in: [] } }), []],
			["above and below", () => notesOfPayments({ sequence: { gt: rent.sequence, lt: rent.sequence + 2n } }), ["Rental"]],
			["from and up to", () => notesOfPayments({ amount: { gte: rent.amount, lte: rental.amount } }), ["Rent", "Rental"]],
			[
				"one UTC day, asked from Honolulu",
				() => notesOfPayments({ "settled_at": { gte: new Date("2026-10-24T14:00:00-10:00"), lt: new Date("2026-10-25T14:00:00-10:00") } }),
				["Rent", "Rental"],
			],
			["after a UTC time", () => notesOfUtcPayments({ "settled_at": { gt: DateTime.makeUnsafe("2026-10-25T12:00:00Z") } }), ["", null]],
			["a pattern", () => notesOfPayments({ note: { like: "Rent_l" } }), ["Rental"]],
			["two fields at once", () => notesOfPayments({ note: { not: null }, "settled_at": deposit.settled_at }), [""]],
			["a field left undefined", () => notesOfPayments({ note: undefined, sequence: deposit.sequence }), [null]],
			[
				"a pair counts only as a whole",
				() =>
					notesOfPayments(
						tupleIn(
							Payment,
							["note", "sequence"],
							[
								["Rent", rent.sequence],
								["Rental", rent.sequence],
							],
							pairTypes,
						),
					),
				["Rent"],
			],
			[
				"three fields of a date, a bigint and a decimal",
				() =>
					notesOfPayments(
						tupleIn(Payment, ["settled_at", "sequence", "amount"], [[rental.settled_at, rental.sequence, rental.amount]], {
							"amount": "numeric",
							"sequence": "int8",
							"settled_at": "timestamptz",
						}),
					),
				["Rental"],
			],
			["a pair with null", () => notesOfPayments(tupleIn(Payment, ["note", "sequence"], [[null, deposit.sequence]], pairTypes)), []],
			["no pairs", () => notesOfPayments(tupleIn(Payment, ["note", "sequence"], [], pairTypes)), []],
			["a whole list", () => sampleIds({ values: [10] }), [1, 3]],
			["the empty list", () => sampleIds({ values: [] }), [2]],
			["a list beside ids", () => sampleIds({ id: { in: [1, 2] }, values: [10] }), [1]],
		]);
	},
);

const REFUSED = "failed with a schema error";
const byId = { direction: "asc", field: "id" };
const unknownField = { direction: "asc", field: "missing" };
const files = { aggregates: { tests: { count: "*" } }, groupBy: ["file"] };

queries.it(
	"a filter or limit that cannot mean anything is refused, and no condition is dropped",
	[queryTables("payments"), fourPayments()],
	function* ({ aggregateUnknown, deleteUnknownPayments, findUnknownPayments, findUnknownSamples, latestRuns, notesOfPayments }) {
		yield* outcomes([
			["a list beside not null", () => findUnknownPayments({ where: { note: { in: ["Rent"], not: null } } }), REFUSED],
			["a list beside a range", () => findUnknownPayments({ where: { note: { gt: "S", in: ["Rent"] } } }), REFUSED],
			["a list that is undefined", () => findUnknownPayments({ where: { note: { in: undefined } } }), REFUSED],
			["a pattern beside not null", () => findUnknownPayments({ where: { note: { like: "R%", not: null } } }), REFUSED],
			["not a value", () => findUnknownPayments({ where: { note: { not: "Rent" } } }), REFUSED],
			["not null on a field that never is", () => findUnknownPayments({ where: { "due_on": { not: null } } }), REFUSED],
			["null for a field that never is", () => findUnknownPayments({ where: { sequence: null } }), REFUSED],
			["a bound that is undefined", () => findUnknownPayments({ where: { note: { gt: undefined } } }), REFUSED],
			["a bound that is null", () => findUnknownPayments({ where: { note: { lt: null } } }), REFUSED],
			["a text bound on a bigint", () => findUnknownPayments({ where: { sequence: { gt: "1" } } }), REFUSED],
			["a bound on a list", () => findUnknownSamples({ where: { values: { gt: [1] } } }), REFUSED],
			["a pattern that is a number", () => findUnknownPayments({ where: { note: { like: 42 } } }), REFUSED],
			["an unknown filter field", () => findUnknownPayments({ where: { missing: 1 } }), REFUSED],
			["an unknown selected field", () => findUnknownPayments({ select: ["missing"] }), REFUSED],
			["an unknown field to order by", () => findUnknownPayments({ orderBy: unknownField }), REFUSED],
			["an unknown second field to order by", () => findUnknownPayments({ orderBy: [byId, unknownField] }), REFUSED],
			["a negative limit", () => findUnknownPayments({ limit: -1 }), REFUSED],
			["half a row", () => findUnknownPayments({ limit: 1.5 }), REFUSED],
			["groups of an unknown field", () => aggregateUnknown({ ...files, groupBy: ["missing"] }), REFUSED],
			["a count of an unknown field", () => aggregateUnknown({ ...files, aggregates: { tests: { count: "missing" } } }), REFUSED],
			["a negative number of groups", () => aggregateUnknown({ ...files, limit: -1 }), REFUSED],
			[
				"a negative number of rows per group",
				() => latestRuns({ limit: -1, orderBy: [{ direction: "desc", field: "id" }], partitionBy: ["repository"] }),
				REFUSED,
			],
			["a delete with a list beside a range", () => deleteUnknownPayments({ note: { gt: "S", in: ["Rent"] } }), REFUSED],
			["payments afterwards", () => notesOfPayments({}), ["Rent", "Rental", "", null]],
		]);
	},
);

queries.it(
	"every read honours the same filter",
	[queryTables("results"), testResults()],
	function* ({ aggregateResults, countResults, latestResults, resultIds, selectResultIds }) {
		const where = {
			...tupleIn(
				TestResult,
				["file", "project"],
				[
					["a.test.ts", "web"],
					["b.test.ts", "web"],
				],
				{ "file": "text", "project": "text" },
			),
			durationMs: { gt: 2 },
			id: { in: [1, 2, 4] },
		};

		yield* outcomes([
			["findMany", () => resultIds(where), [2, 4]],
			["select inside native SQL", () => selectResultIds(where), [2, 4]],
			["count", () => countResults(where), 2],
			["aggregate", () => aggregateResults({ aggregates: { tests: { count: "*" } }, groupBy: ["project"], where }), [{ project: "web", tests: 2 }]],
			["latestPerGroup", () => latestResults(where), [2, 4]],
		]);
	},
);

jsonbFilters.it(
	"a JSON object is compared as a value even when its keys look like operators, and null means SQL NULL",
	[distinctDetails()],
	function* ({ profilesWith }) {
		yield* outcomes([
			["null", () => profilesWith({ details: null }), ["never set"]],
			["gt", () => profilesWith({ details: { gt: 7 } }), ["gt 7"]],
			["in", () => profilesWith({ details: { in: [7] } }), ["in 7"]],
			["gt and in", () => profilesWith({ details: { gt: 7, in: [7] } }), ["gt 7 in 7"]],
			["not null", () => profilesWith({ details: { not: null } }), ["not null"]],
			["one of two objects", () => profilesWith({ details: { in: [{ gt: 7 }, { in: [7] }] } }), ["gt 7", "in 7"]],
		]);
	},
);
