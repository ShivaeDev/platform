import { Effect } from "effect";
import type { Note } from "#modules/chalk/model.ts";
import { findOwnCreature } from "#modules/chalk/server/findOwnCreature.ts";
import { NoteRepository } from "#modules/chalk/server/repositories.ts";

type NewNote = Omit<typeof Note.insert.Type, "checkedAt" | "creatureId" | "endedAt" | "userId">;

// A note is one text or one drawn line in chalk on the page. It belongs to the signed-in visitor and is shown with their creature, their avatar.
export const insertNote = Effect.fn("Chalk.insertNote")(function* (note: NewNote) {
	const notes = yield* NoteRepository;
	const { id: creatureId, userId } = yield* findOwnCreature;
	return yield* notes.insert({ ...note, checkedAt: null, creatureId, endedAt: null, userId });
});
