import { Context, Effect, Schema, SchemaGetter } from "effect";
import { Model } from "effect/schema";
import { makeRepository } from "#repository.ts";
import { Generated } from "#test/Generated.ts";
import { sqlStory } from "#test/sqlStory.ts";

// A codec that needs a service, as an application's own may.
const Bank = Context.Reference("@shivaedev/sql/test/Bank", { defaultValue: () => "bank:" });

const BankKey = Schema.String.pipe(
	Schema.decodeTo(Schema.String, {
		decode: SchemaGetter.transformEffect((value: string) => Effect.map(Bank, (bank) => value.slice(bank.length))),
		encode: SchemaGetter.transformEffect((value: string) => Effect.map(Bank, (bank) => bank + value)),
	}),
);

class Account extends Model.Class<Account>("Account")({
	amount: Schema.NumberFromString,
	email: Schema.String,
	id: Generated,
	key: BankKey,
	origin: Model.Field({ insert: Schema.String, select: Schema.String }),
}) {}

class Reading extends Model.Class<Reading>("Reading")({
	amount: Schema.NumberFromString,
	label: Schema.String,
	note: Schema.optional(Schema.NullOr(Schema.String)),
	sequence: Schema.NumberFromString,
	source: Schema.String,
}) {}

const SEVENTY = Array.from({ length: 70 }, (_, index) => `field${index}`);

class Wide extends Model.Class<Wide>("Wide")({
	...Object.fromEntries(SEVENTY.map((column) => [column, Schema.Int])),
	id: Schema.Int,
}) {}

export function wideRow(id: number) {
	return { ...Object.fromEntries(SEVENTY.map((column) => [column, 1])), id };
}

export const imports = sqlStory({
	name: "imports",
	repositories: Effect.all({
		accounts: makeRepository(Account, { conflictColumns: ["key"], tableName: "accounts" }),
		readings: makeRepository(Reading, { conflictColumns: ["source", "sequence"], idColumn: ["source", "sequence"], tableName: "readings" }),
		wide: makeRepository(Wide, { tableName: "wide" }),
	}),
	tables: `create table accounts (id integer generated always as identity primary key, key text not null unique, email text not null unique,
			amount text not null, origin text not null);
		create table readings (source text not null, sequence text not null, amount text not null check (amount::numeric >= 0), label text not null,
			note text default 'default note', primary key (source, sequence));
		create table wide (id integer primary key, ${SEVENTY.map((column) => `${column} integer not null`).join(", ")})`,
	verbs: {},
});

export const accountOne = imports.trait("rows", "account one of one@example.test holds 52", ({ repositories: { accounts } }) =>
	accounts.insertVoid({ amount: 52, email: "one@example.test", key: "one", origin: "import" }),
);

export const metersRead = imports.trait(
	"rows",
	"the readings 1 to 3 of the meter are 52, 53 and 54, and reading 1 of the other is 55",
	({ repositories: { readings } }) =>
		readings.insertMany([
			{ amount: 52, label: "original", sequence: 1, source: "meter" },
			{ amount: 53, label: "original", sequence: 2, source: "meter" },
			{ amount: 54, label: "original", sequence: 3, source: "meter" },
			{ amount: 55, label: "original", sequence: 1, source: "other" },
		]),
);
