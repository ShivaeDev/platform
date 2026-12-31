import { Effect, Schema } from "effect";
import { query } from "@shivaedev/contract/operation.ts";
import { anyone } from "@shivaedev/sql/anyone.ts";
import { readSql } from "@shivaedev/sql/readSql.ts";
import { notes } from "#modules/notes/model.ts";

const Totals = Schema.Struct({ notes: Schema.Number, pending: Schema.Number, words: Schema.Number });

export const Read = query("statistics", {
	reads: () => [notes.list],
	*run() {
		const [totals] = yield* readSql(Totals)`select count(*)::int as notes, count(*) filter (where word_count is null)::int as pending,
				coalesce(sum(word_count), 0)::int as words from notes where ${anyone}`;
		// An aggregate without grouping always returns one row.
		return yield* Effect.orDie(Effect.fromNullishOr(totals));
	},
});
