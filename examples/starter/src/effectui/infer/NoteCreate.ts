import type { NotesClient } from "#effectui/client.ts";
import { createForm } from "#effectui/infer/formFor.ts";

export const noteCreate = (notes: NotesClient) =>
	createForm(notes.create, {
		view: (ui, note) =>
			ui.form(
				note.$,
				ui.row(note.title("New note", { placeholder: "Something to remember" }), ui.save(note.$, "Add note", "Adding…")),
				ui.hint(note.$.saved === null ? "Notes are saved to PostgreSQL." : `Added ${note.$.saved.title}`),
			),
	});
