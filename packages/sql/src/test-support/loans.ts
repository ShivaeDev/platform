import { Effect, Schema } from "effect";
import { Model } from "effect/schema";
import { collection } from "@shivaedev/changes/keys.ts";
import { daterange } from "#daterange.ts";
import { makeRepository } from "#test/makeRepository.ts";
import { sqlStory } from "#test/sqlStory.ts";

// `Days` of `@shivaedev/identity`, which this package doesn't need, by its brand.
const Day = Schema.String.check(Schema.isPattern(/^\d{4}-\d{2}-\d{2}$/u));
export const Days = Schema.Struct({ from: Day, to: Day }).pipe(Schema.brand("@shivaedev/identity/Days"));

export class Loan extends Model.Class<Loan>("Loan")({
	days: daterange(Days),
	id: Schema.Int,
	kept: Schema.NullOr(daterange(Days)),
	tool: Schema.Int,
}) {}

class AskedLoan extends Model.Class<AskedLoan>("AskedLoan")({ agreed: Schema.Boolean, days: daterange(Days), id: Schema.Int, tool: Schema.Int }) {}

export const loans = sqlStory({
	name: "loans of tools",
	repositories: Effect.all({
		asked: makeRepository(AskedLoan, { keepsDeleted: true, table: "asked" }),
		loans: makeRepository(Loan, { table: collection("loans", Schema.Number) }),
	}),
	tables: `create extension if not exists btree_gist;
		create table loans (id integer primary key, tool integer not null, days daterange not null, kept daterange, constraint loans_free exclude using gist (tool with =, days with &&));
		create table asked (id integer primary key, tool integer not null, days daterange not null, agreed boolean not null,
			constraint asked_free exclude using gist (tool with =, days with &&) where (agreed))`,
	verbs: {},
});
