import type { Diary, Me } from "#test/notes/Diary.ts";
import type { Notes } from "#test/notes/Notes.ts";
import type { Connected } from "#ui/connect.ts";

// What the server of this app answers.
export type NotesContracts = Readonly<{
	diary: typeof Diary;
	me: typeof Me;
	notes: typeof Notes;
}>;

export type NotesApi = Connected<NotesContracts>["api"];
