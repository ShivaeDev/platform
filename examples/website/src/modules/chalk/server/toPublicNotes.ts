import { Effect } from "effect";
import type { Note } from "#modules/chalk/model.ts";
import { withCreatures } from "#modules/chalk/server/withCreatures.ts";
import type { PublicNote } from "#modules/chalk/shapes.ts";

// A note is a text or a drawn line. A text is "live" once the check for adverts and insults has let it through, and a line, which needs no check,
// once it is finished. Later the janitor removes the note because of its age ("swept"), or a visitor wipes it away ("wiped").
const STAGES_WITH_PUBLIC_CONTENT: ReadonlySet<Note["stage"]> = new Set(["live", "swept", "wiped"]);

// These notes as everybody may see them: with the creature, the avatar of the visitor who made them, instead of the account, and without their
// content, the text or the pieces of the line, in every other stage.
export const toPublicNotes = Effect.fn("Chalk.toPublicNotes")(function* (rows: readonly Note[]) {
	return (yield* withCreatures(rows)).map(({ block: _block, pieces, text, userId: _userId, ...note }): typeof PublicNote.Type => {
		const isContentPublic = STAGES_WITH_PUBLIC_CONTENT.has(note.stage);
		return { ...note, pieces: isContentPublic ? pieces : null, text: isContentPublic ? text : null };
	});
});
