import type { NotesClient } from "#effectui/client.ts";
import { createForm } from "#effectui/helpers/createForm.ts";
import { Note } from "#modules/notes/model.ts";

export const noteCreate = (notes: NotesClient) =>
	createForm("CreateNote", notes.create, {
		fields: { title: Note.fields.title },
		input: ({ title }) => ({ title }),
		view: (ui, form) =>
			ui.form(
				form,
				ui.row(ui.field(form, "title", "New note", "Something to remember"), ui.save(form, "Add note", "Adding…")),
				ui.hint(form.saved === null ? "Notes are saved to PostgreSQL." : `Added ${form.saved.title}`),
			),
	});
