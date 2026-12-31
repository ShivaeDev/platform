import { DateTime, Effect, Schema } from "effect";
import { query } from "@shivaedev/contract/operation.ts";
import { anyone } from "@shivaedev/sql/anyone.ts";
import { readSql } from "@shivaedev/sql/readSql.ts";
import { notes, rubs } from "#modules/chalk/model.ts";
import { JANITOR_COMES_AFTER_SECONDS } from "#modules/chalk/server/janitor.ts";

const Range = Schema.Struct({ firstNotes: Schema.Int, firstRubs: Schema.Int, lastNotes: Schema.Int, lastRubs: Schema.Int });

// Which blocks hold everything since the janitor came. A window reads each block by itself, so a new note sends its own block again and no other.
export const Blocks = query("blocks", {
	readPolicy: () => Effect.succeed(true),
	reads: () => [notes.list, rubs.list],
	*run() {
		const since = DateTime.toDateUtc(DateTime.subtract(yield* DateTime.now, { seconds: JANITOR_COMES_AFTER_SECONDS + 60 }));
		const [blocks] = yield* readSql(Range)`select n.first_notes, n.last_notes, r.first_rubs, r.last_rubs
			from (select coalesce(min(block), 0) as first_notes, coalesce(max(block), -1) as last_notes from notes where ${anyone} and created_at >= ${since}) n,
				(select coalesce(min(block), 0) as first_rubs, coalesce(max(block), -1) as last_rubs from rubs where began_at >= ${since}) r`;
		return blocks ?? { firstNotes: 0, firstRubs: 0, lastNotes: -1, lastRubs: -1 };
	},
});
