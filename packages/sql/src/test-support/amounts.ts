import { Schema } from "effect";
import { Model } from "effect/schema";
import { Cents } from "@shivaedev/money/cents.ts";
import { makeRepository } from "#test/makeRepository.ts";
import { sqlStory } from "#test/sqlStory.ts";

class Line extends Model.Class<Line>("Line")({ amount: Cents, hours: Schema.Finite, id: Schema.Int, rate: Cents }) {}

export const amounts = sqlStory({
	name: "amounts of money",
	repositories: makeRepository(Line, { table: "lines" }),
	tables: `create table lines (
		id integer primary key,
		amount double precision not null check (amount = amount::bigint),
		hours double precision not null,
		rate double precision not null check (rate = rate::bigint)
	)`,
	verbs: {},
});
