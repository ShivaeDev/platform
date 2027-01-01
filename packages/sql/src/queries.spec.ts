import { Array as Arr, DateTime, Effect, Option } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { BY_ID } from "#test/Generated.ts";
import { attempt } from "#test/outcome.ts";
import { profiles, rulesNamedAfterLimits } from "#test/profiles.ts";
import {
	deposit,
	fourPayments,
	indexedPairs,
	linesNamed,
	Pair,
	Payment,
	queries,
	rent,
	rental,
	TestResult,
	testResults,
	threeSamples,
} from "#test/queries.ts";
import { queryPlan } from "#test/queryPlan.ts";
import { unchecked } from "#test/unchecked.ts";
import { tupleIn } from "#tupleIn.ts";

const pairTypes = { "note": "text", "sequence": "int8" } as const;
const halfMatches = [
	["Rent", rent.sequence],
	["Rental", rent.sequence],
] as const;

queries.it("a filter finds exactly the payments its operator means", [fourPayments, threeSamples], function* ({ payments, samples, utcPayments }) {
	function notes(where: NonNullable<Parameters<typeof payments.findMany>[0]>["where"]) {
		return () => Effect.map(payments.findMany({ orderBy: BY_ID, where: where ?? {} }), (rows) => rows.map(({ note }) => note));
	}
	function ids(where: NonNullable<Parameters<typeof samples.findMany>[0]>["where"]) {
		return () => Effect.map(samples.findMany({ orderBy: BY_ID, where: where ?? {} }), (rows) => rows.map(({ id }) => id));
	}
	const honoluluDay = { gte: new Date("2026-10-24T14:00:00-10:00"), lt: new Date("2026-10-25T14:00:00-10:00") };
	const afterNoon = { gt: DateTime.makeUnsafe("2026-10-25T12:00:00Z") };
	const settled = tupleIn(Payment, ["settled_at", "sequence", "amount"], [[rental.settled_at, rental.sequence, rental.amount]], {
		"amount": "numeric",
		"sequence": "int8",
		"settled_at": "timestamptz",
	});

	yield* outcomes([
		["text", notes({ note: "Rent" }), ["Rent"]],
		["a decimal beyond Number", notes({ amount: rental.amount }), ["Rental"]],
		["a bigint beyond Number", notes({ sequence: rent.sequence }), ["Rent"]],
		["no note", notes({ note: null }), [null]],
		["any note, the empty one too", notes({ note: { not: null } }), ["Rent", "Rental", ""]],
		["one of two amounts", notes({ amount: { in: [rent.amount, deposit.amount] } }), ["Rent", null]],
		["one of no amounts", notes({ amount: { in: [] } }), []],
		["above and below", notes({ sequence: { gt: rent.sequence, lt: rent.sequence + 2n } }), ["Rental"]],
		["from and up to", notes({ amount: { gte: rent.amount, lte: rental.amount } }), ["Rent", "Rental"]],
		["one UTC day, asked from Honolulu", notes({ "settled_at": honoluluDay }), ["Rent", "Rental"]],
		["after a UTC time", () => utcPayments.findMany({ orderBy: BY_ID, where: { "settled_at": afterNoon } }), [{ note: "" }, { note: null }]],
		["a pattern", notes({ note: { like: "Rent_l" } }), ["Rental"]],
		["two fields at once", notes({ note: { not: null }, "settled_at": deposit.settled_at }), [""]],
		["a pair counts only as a whole", notes(tupleIn(Payment, ["note", "sequence"], halfMatches, pairTypes)), ["Rent"]],
		["three fields of a date, a bigint and a decimal", notes(settled), ["Rental"]],
		["a pair with null", notes(tupleIn(Payment, ["note", "sequence"], [[null, deposit.sequence]], pairTypes)), []],
		["no pairs", notes(tupleIn(Payment, ["note", "sequence"], [], pairTypes)), []],
		["a whole list", ids({ values: [10] }), [1, 3]],
		["the empty list", ids({ values: [] }), [2]],
		["a list beside ids", ids({ id: { in: [1, 2] }, values: [10] }), [1]],
	]);
});

queries.it(
	"a filter or limit that cannot mean anything is refused, and no condition is dropped",
	[fourPayments],
	function* ({ payments: { count, delete: remove, findMany } }) {
		function finding(query: unknown) {
			return () => attempt(unchecked(findMany)(query));
		}
		const listAndRange = { note: { gt: "S", in: ["Rent"] } };

		yield* outcomes([
			["a list beside a range", finding({ where: listAndRange }), "failed with schema error at note.in"],
			["a field that is undefined", finding({ where: { note: undefined } }), "failed with schema error at where.note"],
			["a list that is undefined", finding({ where: { note: { in: undefined } } }), "failed with schema error at note"],
			["a bound that is undefined", finding({ where: { note: { gt: undefined } } }), "failed with schema error at note.gt"],
			["a bound that is null", finding({ where: { note: { lt: null } } }), "failed with schema error at note.lt"],
			["an unknown filter field", finding({ where: { missing: 1 } }), "failed with schema error at missing"],
			["an unknown field to order by", finding({ orderBy: { direction: "asc", field: "missing" } }), "failed with schema error at missing"],
			["a negative limit", finding({ limit: -1 }), "failed with schema error: Expected a value greater than or equal to 0"],
			["a delete with a list beside a range", () => attempt(unchecked(remove)(listAndRange)), "failed with schema error at note.in"],
			["payments afterwards", () => count({}), 4],
		]);
	},
);

queries.it("every read honours the same filter", [testResults], function* ({ results }) {
	const files = tupleIn(
		TestResult,
		["file", "project"],
		[
			["a.test.ts", "web"],
			["b.test.ts", "web"],
		],
		{ "file": "text", "project": "text" },
	);
	const where = { ...files, durationMs: { gt: 2 }, id: { in: [1, 2, 4] } };

	yield* outcomes([
		["findMany", () => results.findMany({ orderBy: BY_ID, where }), [{ id: 2 }, { id: 4 }]],
		["count", () => results.count({ where }), 2],
		["aggregate", () => results.aggregate({ aggregates: { tests: { count: "*" } }, groupBy: ["project"], where }), [{ project: "web", tests: 2 }]],
		["latestPerGroup", () => results.latestPerGroup({ limit: 1, orderBy: [BY_ID], partitionBy: ["file"], where }), [{ id: 2 }, { id: 4 }]],
	]);
});

profiles.it(
	"a JSON object is compared as a value even when its keys look like operators, and null means SQL NULL",
	[rulesNamedAfterLimits],
	function* ({ rules: { findMany } }) {
		function limited(limits: Exclude<NonNullable<NonNullable<Parameters<typeof findMany>[0]>["where"]>["limits"], undefined>) {
			return () => Effect.map(findMany({ orderBy: BY_ID, where: { limits } }), (rows) => rows.map(({ name }) => name));
		}

		yield* outcomes([
			["null", limited(null), ["never set"]],
			["gt", limited({ gt: 7 }), ["gt 7"]],
			["in", limited({ in: [7] }), ["in 7"]],
			["gt and in", limited({ gt: 7, in: [7] }), ["gt 7 in 7"]],
			["not null", limited({ not: null }), ["not null"]],
			["one of two objects", limited({ in: [{ gt: 7 }, { in: [7] }] }), ["gt 7", "in 7"]],
		]);
	},
);

const types = { a: "text", b: "text" } as const;

// 33,000 pairs are 66,000 values. A statement takes at most 65,535 parameters, and a lookup beyond that once took production down.
queries.it("33,000 pairs fit into one lookup", [], function* ({ pairs }) {
	const wanted = Arr.makeBy(33_000, (index) => [`row-${index}`, index] as const);
	yield* pairs.insertMany([
		{ a: "row-32999", b: 32_999, kind: "X" },
		{ a: "row-32999", b: 1, kind: "X" },
	]);

	yield* outcomes([["found", () => pairs.findMany({ where: tupleIn(Pair, ["a", "b"], wanted, types) }), [{ a: "row-32999", b: 32_999, kind: "X" }]]]);
});

queries.it("a pair lookup uses both columns of the index", [indexedPairs], function* ({ pairs, sql, statements }) {
	const wanted = [["stored-1", 1] as const, ["stored-27", 27] as const];

	yield* outcomes([
		["found", () => pairs.findMany({ where: tupleIn(Pair, ["a", "b"], wanted, types) }), [{ b: 1 }, { b: 27 }]],
		["plan", () => Effect.flatMap(statements(), (sent) => queryPlan(sql, sent)), { conditions: [expect.stringMatching(/a = .* AND .*b = /u)] }],
	]);
});

queries.it(
	"rows come in the requested order before the limit cuts, and findOne gives the first of them or none",
	[linesNamed("Bread", "Apples", "Bread", "Apples")],
	function* ({ lines: { findMany, findOne } }) {
		const orderBy = [
			{ direction: "asc", field: "name" },
			{ direction: "desc", field: "id" },
		] as const;

		yield* outcomes([
			["first three", () => findMany({ limit: 3, orderBy, select: ["id"] }), [{ id: 4 }, { id: 2 }, { id: 3 }]],
			["last name first", () => findMany({ limit: 1, orderBy: { direction: "desc", field: "name" } }), [{ name: "Bread" }]],
			["first bread", () => findOne({ orderBy, where: { name: "Bread" } }), Option.some({ id: 3 })],
			["first cheese", () => findOne({ orderBy, where: { name: "Cheese" } }), Option.none()],
		]);
	},
);
