import { DateTime, Effect, Schema } from "effect";
import { query } from "@shivaedev/contract/operation.ts";
import { anyone } from "@shivaedev/sql/anyone.ts";
import { readSql } from "@shivaedev/sql/readSql.ts";
import { notes, wiperPaths } from "#modules/chalk/model.ts";
import { LONGEST_NOTE_LIFETIME_SECONDS } from "#modules/chalk/noteLifetime.ts";
import { waitInCrowd } from "#modules/chalk/server/waitInCrowd.ts";

const BlockNumbers = Schema.Struct({
	firstNoteBlock: Schema.Int,
	firstPathBlock: Schema.Int,
	lastNoteBlock: Schema.Int,
	lastPathBlock: Schema.Int,
});

// A range that ends before it begins holds no block.
const EMPTY_RANGES = { firstNoteBlock: 0, firstPathBlock: 0, lastNoteBlock: -1, lastPathBlock: -1 };

// Notes and wiper paths are numbered, and a block is a fixed count of them in a row. This tells a browser which blocks can still hold chalk.
// It then reads each block with a query of its own, so that a new note makes the server send one block again and not the whole chalkboard.
export const BlockRange = query("blockRange", {
	readPolicy: () => Effect.succeed(true),
	reads: () => [notes.list, wiperPaths.list],
	*run() {
		yield* waitInCrowd;
		const since = DateTime.toDateUtc(DateTime.subtract(yield* DateTime.now, { seconds: LONGEST_NOTE_LIFETIME_SECONDS }));
		const [ranges] = yield* readSql(BlockNumbers)`select first_note_block, last_note_block, first_path_block, last_path_block
			from (select coalesce(min(block), 0) as first_note_block, coalesce(max(block), -1) as last_note_block
					from notes where ${anyone} and created_at >= ${since}) note_range,
				(select coalesce(min(block), 0) as first_path_block, coalesce(max(block), -1) as last_path_block
					from wiper_paths where began_at >= ${since}) path_range`;
		return ranges ?? EMPTY_RANGES;
	},
});
