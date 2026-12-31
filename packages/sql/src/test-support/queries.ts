import { BigDecimal, Effect, Schema, SchemaGetter } from "effect";
import { Model } from "effect/schema";
import { vi } from "vitest";
import { int8 } from "#int8.ts";
import { makeRepository } from "#repository.ts";
import { Generated } from "#test/Generated.ts";
import { sqlStory } from "#test/sqlStory.ts";

const Note = Schema.NullOr(Schema.String);

export class Payment extends Model.Class<Payment>("Payment")({
	amount: Schema.BigDecimalFromString,
	"due_on": Schema.String,
	id: Generated,
	"local_time": Schema.Date,
	note: Note,
	sequence: int8(Schema.BigInt),
	"settled_at": Schema.Date,
}) {}

class UtcPayment extends Model.Class<UtcPayment>("UtcPayment")({ id: Schema.Int, note: Note, "settled_at": Schema.DateTimeUtcFromDate }) {}

class Line extends Model.Class<Line>("Line")({
	amount: Schema.NumberFromString.check(Schema.isFinite()),
	id: Generated,
	name: Schema.String,
	note: Note,
}) {}

const Capitals = Schema.String.pipe(
	Schema.decodeTo(Schema.String, {
		decode: SchemaGetter.transform((value: string) => value.toUpperCase()),
		encode: SchemaGetter.transform((value: string) => value.toLowerCase()),
	}),
);

export class Pair extends Model.Class<Pair>("Pair")({ a: Schema.String, b: Schema.NumberFromString, id: Generated, kind: Capitals }) {}

export class LedgerEntry extends Model.Class<LedgerEntry>("LedgerEntry")({ account: Schema.String, sequence: int8(Schema.BigInt) }) {}

class Sample extends Model.Class<Sample>("Sample")({ id: Schema.Int, values: Schema.Array(Schema.Int) }) {}

export class TestResult extends Model.Class<TestResult>("TestResult")({
	durationMs: Schema.Int,
	file: Schema.String,
	id: Schema.Int,
	project: Schema.String,
	weight: Schema.NullOr(Schema.BigDecimalFromString),
}) {}

class Run extends Model.Class<Run>("Run")({
	id: Schema.Int,
	repository: Schema.NumberFromString.check(Schema.isInt()),
	status: Schema.String,
	workflow: Note,
}) {}

export const queries = sqlStory({
	name: "queries",
	repositories: Effect.all({
		ledger: makeRepository(LedgerEntry, { idColumn: ["account", "sequence"], tableName: "ledger" }),
		lines: makeRepository(Line, { tableName: "lines" }),
		pairs: makeRepository(Pair, { tableName: "pairs" }),
		payments: makeRepository(Payment, { tableName: "payments" }),
		results: makeRepository(TestResult, { tableName: "results" }),
		runs: makeRepository(Run, { tableName: "runs" }),
		samples: makeRepository(Sample, { tableName: "samples" }),
		utcPayments: makeRepository(UtcPayment, { tableName: "payments" }),
	}),
	tables: `create table ledger (account text not null, sequence bigint not null, primary key (account, sequence));
		create table lines (id integer generated always as identity primary key, name text not null, amount text not null, note text);
		create table pairs (id integer generated always as identity primary key, a text not null, b text not null, kind text not null);
		create table payments (id integer generated always as identity primary key, amount numeric(36, 12) not null, sequence int8 not null,
			due_on date not null, settled_at timestamptz not null, local_time timestamp without time zone not null, note text);
		create table results (id integer primary key, file text not null, project text not null, "durationMs" integer not null, weight numeric);
		create table runs (id integer primary key, repository numeric not null, workflow text, status text not null);
		create table samples (id integer primary key, values int4[] not null)`,
	verbs: {},
});

export const payment = {
	amount: BigDecimal.fromStringUnsafe("9007199254740993.123456789012"),
	"due_on": "2026-09-30",
	"local_time": new Date("2026-09-19T10:11:12.345Z"),
	note: null,
	sequence: 9_223_372_036_854_775_807n,
	"settled_at": new Date("2026-09-19T10:11:12.345Z"),
};

export const rent = {
	amount: BigDecimal.fromStringUnsafe("9007199254740993.1"),
	note: "Rent",
	sequence: 9_007_199_254_740_993n,
	"settled_at": new Date("2026-10-25T00:00:00Z"),
};
export const rental = {
	amount: BigDecimal.fromStringUnsafe("9007199254740993.2"),
	note: "Rental",
	sequence: 9_007_199_254_740_994n,
	"settled_at": new Date("2026-10-25T12:00:00Z"),
};
export const deposit = { amount: BigDecimal.fromStringUnsafe("42.125"), note: null, sequence: 1n, "settled_at": new Date("2026-10-26T00:00:00Z") };
const unnamed = {
	amount: BigDecimal.fromStringUnsafe("9007199254740993.3"),
	note: "",
	sequence: 9_007_199_254_740_995n,
	"settled_at": deposit.settled_at,
};

export const fourPayments = queries.trait(
	"rows",
	"there are the payments Rent, Rental, one with an empty note and a deposit without one; all but the deposit have an amount and a sequence beyond Number",
	({ repositories: { payments } }) => payments.insertMany([rent, rental, unnamed, deposit].map((row) => ({ ...payment, ...row }))),
);

export const threeSamples = queries.trait("rows", "samples 1 and 3 hold the list [10], sample 2 an empty list", ({ repositories: { samples } }) =>
	samples.insertMany([
		{ id: 1, values: [10] },
		{ id: 2, values: [] },
		{ id: 3, values: [10] },
	]),
);

export const testResults = queries.trait("rows", "there are five test results of three files and two projects", ({ repositories: { results } }) =>
	results.insertMany([
		{ durationMs: 2, file: "a.test.ts", id: 1, project: "web", weight: BigDecimal.fromStringUnsafe("9007199254740993.125") },
		{ durationMs: 3, file: "a.test.ts", id: 2, project: "web", weight: null },
		{ durationMs: 20, file: "a.test.ts", id: 3, project: "api", weight: BigDecimal.fromStringUnsafe("0.125") },
		{ durationMs: 9, file: "b.test.ts", id: 4, project: "web", weight: BigDecimal.fromStringUnsafe("0.25") },
		{ durationMs: 1, file: "c.test.ts", id: 5, project: "api", weight: null },
	]),
);

export const indexedRuns = queries.trait(
	"rows",
	"repositories 1, 2 and 3 have 3,000 indexed runs each, by rising id: a third of build, a third of deploy and a third without a workflow; even ids are completed",
	({ sql }) =>
		Effect.andThen(
			sql`insert into runs select id, (id - 1) / 3000 + 1, case (id - 1) / 1000 % 3 when 0 then 'build' when 1 then 'deploy' end,
				case id % 2 when 0 then 'completed' else 'queued' end from generate_series(1, 9000) as id`,
			Effect.andThen(sql`create index on runs (repository, workflow, id desc)`, sql`analyze runs`),
		),
);

export const indexedPairs = queries.trait("rows", "there are 9,000 pairs with an index on a and b", ({ sql }) =>
	Effect.andThen(
		sql`insert into pairs (a, b, kind) select 'stored-' || id, id::text, 'x' from generate_series(1, 9000) as id`,
		Effect.andThen(sql`create index on pairs (a, b)`, sql`analyze pairs`),
	),
);

export function linesNamed(...names: readonly string[]) {
	return queries.trait("rows", `the lines 1 to ${names.length} are ${names.join(", ")}`, ({ repositories: { lines } }) =>
		lines.insertMany(names.map((name) => ({ amount: 1, name, note: null }))),
	);
}

export const amountIsText = queries.trait("rows", "raw SQL stored a line whose amount is no number", ({ sql }) =>
	Effect.asVoid(sql`insert into lines (name, amount) values ('Imported', 'not-a-number')`),
);

export const inNewYork = queries.trait("rows", "the server runs in New York", function* () {
	vi.stubEnv("TZ", "America/New_York");
	yield* Effect.addFinalizer(() => Effect.sync(() => vi.unstubAllEnvs()));
});
