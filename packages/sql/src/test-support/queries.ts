import { BigDecimal, Effect } from "effect";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { createQueryTables, type Table } from "#test/createQueryTables.ts";
import { crossTableReads } from "#test/cross-table/reads.ts";
import { onPostgres } from "#test/engines.ts";
import { type QueryEngine, queryEngine } from "#test/queryEngine.ts";
import { payment } from "#test/queryModels.ts";
import { queryVerbs } from "#test/queryVerbs.ts";

export const queries = storyKit({
	...onPostgres,
	create: queryEngine,
	inspect: (engine: QueryEngine) => ({ announced: engine.announced, statements: engine.statements }),
	name: "PostgreSQL queries",
	stages: ["tables", "rows"],
	verbs: (engine: QueryEngine, story) => queryVerbs(engine, story.tell),
});

export function queryTables(...selected: readonly Table[]) {
	return queries.trait("tables", `the query uses the ${selected.join(", ")} tables`, ({ sql, tables }) => createQueryTables(sql, tables, selected));
}

const resultRows = [
	{ durationMs: 2, failed: true, file: "a.test.ts", id: 1, project: "web", weight: BigDecimal.fromStringUnsafe("9007199254740993.125") },
	{ durationMs: 3, failed: false, file: "a.test.ts", id: 2, project: "web", weight: null },
	{ durationMs: 20, failed: true, file: "a.test.ts", id: 3, project: "api", weight: BigDecimal.fromStringUnsafe("0.125") },
	{ durationMs: 9, failed: false, file: "b.test.ts", id: 4, project: "web", weight: BigDecimal.fromStringUnsafe("0.25") },
	{ durationMs: 1, failed: null, file: "c.test.ts", id: 5, project: "api", weight: null },
];

export function testResults() {
	return queries.trait(
		"rows",
		"five test results: a.test.ts has two web and one api result, b.test.ts one web result, c.test.ts one api result with no outcome or weight",
		({ results }) => Effect.asVoid(results.insertMany(resultRows)),
	);
}

export function dashboardRows() {
	return queries.trait(
		"rows",
		"pull requests First (10:00), Unreported (11:00) and Latest (12:00 UTC) live in one table, and reports 10 (score 7) for First and 30 (score 9) for Latest in another",
		function* (engine) {
			engine.dashboard.reads = yield* crossTableReads;
		},
	);
}

export function reportScoreIsInvalid() {
	return queries.trait("rows", "report 30's stored score is the text 'invalid'", function* ({ dashboard, sql }) {
		const reports = dashboard.reads?.tables.reports ?? "";
		yield* sql`update ${sql(reports)} set score = 'invalid' where id = 30`;
	});
}

export function indexedRuns() {
	return queries.trait(
		"rows",
		"9,000 indexed runs: repository 1 has ids 1-3000, 2 has 3001-6000 and 3 the rest; the first third of each is build, the second deploy, the last no workflow, and even ids are completed",
		({ sql, tables }) =>
			Effect.gen(function* () {
				yield* sql`create index on ${sql(tables.runs)} (repository, workflow, id desc)`;
				yield* sql`insert into ${sql(tables.runs)} select id, (id - 1) / 3000 + 1,
					case (id - 1) / 1000 % 3 when 0 then 'build' when 1 then 'deploy' else null end,
					case id % 2 when 0 then 'completed' else 'queued' end from generate_series(1, 9000) as id`;
				yield* sql`analyze ${sql(tables.runs)}`;
			}),
	);
}

export function indexedPairs() {
	return queries.trait("rows", "9,000 distinct pairs with an index on a and b", ({ sql, tables }) =>
		Effect.gen(function* () {
			yield* sql`create index on ${sql(tables.partialRows)} (a, b)`;
			yield* sql`insert into ${sql(tables.partialRows)} (a, b, kind, value)
				select 'stored-' || id, id::text, 'x', 10 from generate_series(1, 9000) as id`;
			yield* sql`analyze ${sql(tables.partialRows)}`;
		}),
	);
}

const amount = BigDecimal.fromStringUnsafe;

export const paymentRows = {
	deposit: { amount: amount("42.125"), note: null, sequence: 1n, "settled_at": new Date("2026-10-26T00:00:00Z") },
	rent: { amount: amount("9007199254740993.1"), note: "Rent", sequence: 9_007_199_254_740_993n, "settled_at": new Date("2026-10-25T00:00:00Z") },
	rental: { amount: amount("9007199254740993.2"), note: "Rental", sequence: 9_007_199_254_740_994n, "settled_at": new Date("2026-10-25T12:00:00Z") },
	unnamed: { amount: amount("9007199254740993.3"), note: "", sequence: 9_007_199_254_740_995n, "settled_at": new Date("2026-10-26T00:00:00Z") },
};

export function fourPayments() {
	const { deposit, rent, rental, unnamed } = paymentRows;
	return queries.trait(
		"rows",
		"Rent and Rental were settled on October 25 UTC, a payment with an empty note and a deposit without one at the next midnight; all but the deposit have an amount and a sequence beyond Number",
		({ payments }) => Effect.asVoid(payments.insertMany([rent, rental, unnamed, deposit].map((row) => ({ ...payment, ...row })))),
	);
}

export function threeSamples() {
	return queries.trait("rows", "samples 1 and 3 hold the list [10], sample 2 an empty list", ({ samples }) =>
		Effect.asVoid(
			samples.insertMany([
				{ id: 1, values: [10] },
				{ id: 2, values: [] },
				{ id: 3, values: [10] },
			]),
		),
	);
}

export function linesExist(...names: readonly string[]) {
	return queries.trait("rows", `the lines ${names.join(", ")} have the ids 1 to ${names.length}`, ({ lines }) =>
		Effect.asVoid(lines.insertMany(names.map((name) => ({ amount: 1, name, note: null })))),
	);
}

export function lineAmountIsText(text: string) {
	return queries.trait("rows", `raw SQL stored a line whose amount is the text "${text}"`, ({ sql, tables }) =>
		Effect.asVoid(sql`insert into ${sql(tables.lines)} (name, amount) values ('Imported', ${text})`),
	);
}
