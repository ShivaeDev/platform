import { DateTime, Effect, Schema } from "effect";
import { query } from "@shivaedev/contract/operation.ts";
import { serverFigures } from "#modules/chalk/server/figures.ts";
import { NoteReader } from "#modules/chalk/server/note-reader/service.ts";
import { toPublicNotes } from "#modules/chalk/server/toPublicNotes.ts";
import { waitInCrowd } from "#modules/chalk/server/waitInCrowd.ts";

const ENDED_NOTE_STAYS_SECONDS = 6;

// The texts and drawn lines on the chalkboard, newest first. A browser asks for them in blocks, which are notes with consecutive ids.
// A note that a visitor or the janitor removed stays in the answer for some seconds, so that every browser can show how it disappears.
export const Notes = query("notes", {
	payload: { blocks: Schema.Array(Schema.Int) },
	readPolicy: () => Effect.succeed(true),
	*run({ blocks }) {
		yield* waitInCrowd;
		const recently = DateTime.subtract(yield* DateTime.now, { seconds: ENDED_NOTE_STAYS_SECONDS });
		const rows = yield* (yield* NoteReader).readBlocks(blocks);
		const notesToShow = rows.filter(({ endedAt }) => endedAt === null || DateTime.isGreaterThanOrEqualTo(endedAt, recently));
		return { notes: yield* toPublicNotes(notesToShow), ...(yield* serverFigures) };
	},
});
