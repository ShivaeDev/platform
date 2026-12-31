import { command } from "@shivaedev/contract/operation.ts";
import { NoteVersion } from "#modules/notes/model.ts";
import { ownedNote } from "#modules/notes/server/owned.ts";
import { NotesRepository } from "#modules/notes/server/Repository.ts";

export const Delete = command("delete", {
	payload: NoteVersion,
	*run({ id, version }) {
		const repository = yield* NotesRepository;
		const { userId } = yield* ownedNote(id);
		yield* repository.delete({ id, userId }, version);
	},
});
