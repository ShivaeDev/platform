import { form } from "#effectui/form/form.ts";
import type { NotesClient } from "#effectui/client.ts";

export const noteCreate = (notes: NotesClient) =>
	form(notes.create, (note, { hint, row, save, saved }) => [
		row(note.title("New note", { placeholder: "Something to remember" }), save("Add note")),
		hint(saved ? `Added ${saved.title}` : "Notes are saved to PostgreSQL."),
	]);
