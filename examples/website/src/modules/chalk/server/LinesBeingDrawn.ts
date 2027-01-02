import { DateTime, Effect, Schema } from "effect";
import { query } from "@shivaedev/contract/operation.ts";
import { readSql } from "@shivaedev/sql/readSql.ts";
import { Line, lines } from "#modules/chalk/model.ts";
import { serverFigures } from "#modules/chalk/server/figures.ts";

const FINISHED_LINE_STAYS_SECONDS = 3;

const ShownLine = Schema.Struct({
	noteId: Schema.Int,
	pieces: Line.fields.pieces,
	sweptPieces: Schema.Int,
	updatedAt: Schema.DateTimeUtcFromDate,
});

// The lines that visitors are drawing and those that the janitor is removing piece by piece. A finished line is also a note, which the query
// "notes" sends whole. It stays here until that note has arrived, and while the janitor removes it only to say how many pieces are gone.
export const LinesBeingDrawn = query("linesBeingDrawn", {
	readPolicy: () => Effect.succeed(true),
	reads: () => [lines.list],
	*run() {
		const now = yield* DateTime.now;
		const aMinuteAgo = DateTime.toDateUtc(DateTime.subtract(now, { minutes: 1 }));
		const recently = DateTime.toDateUtc(DateTime.subtract(now, { seconds: FINISHED_LINE_STAYS_SECONDS }));
		const shownLines = yield* readSql(ShownLine)`select note_id, case when done and swept_pieces > 0 then '[]'::jsonb else pieces end as pieces,
				swept_pieces, updated_at
			from lines
			where updated_at >= ${aMinuteAgo} and (not done or swept_pieces > 0 or updated_at >= ${recently})
			order by note_id desc`;
		return { lines: shownLines, ...(yield* serverFigures) };
	},
});
