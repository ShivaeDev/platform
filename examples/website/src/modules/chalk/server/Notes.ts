import { DateTime, Effect, Schema } from "effect";
import { query } from "@shivaedev/contract/operation.ts";
import { anyone } from "@shivaedev/sql/anyone.ts";
import { answerStamp } from "#modules/chalk/server/answerStamp.ts";
import { publicNotes } from "#modules/chalk/server/publicNotes.ts";
import { NoteRepository } from "#modules/chalk/server/repositories.ts";

const ENDED_NOTE_STAYS_SECONDS = 6;

// The texts and drawn lines on the chalkboard, newest first. A browser asks for them in blocks, which are notes with consecutive ids.
// A note that a visitor or the janitor removed stays in the answer for some seconds, so that every browser can show how it disappears.
export const Notes = query("notes", {
	payload: { blocks: Schema.Array(Schema.Int) },
	readPolicy: () => Effect.succeed(true),
	*run({ blocks }) {
		const recently = DateTime.subtract(yield* DateTime.now, { seconds: ENDED_NOTE_STAYS_SECONDS });
		const rows = yield* (yield* NoteRepository).findMany({
			orderBy: { direction: "desc", field: "id" },
			where: { block: { in: blocks }, userId: anyone },
		});
		const notesToShow = rows.filter(({ endedAt }) => endedAt === null || DateTime.isGreaterThanOrEqualTo(endedAt, recently));
		return { notes: yield* publicNotes(notesToShow), ...(yield* answerStamp) };
	},
});
