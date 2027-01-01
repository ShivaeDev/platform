import { form } from "@shivaedev/form/ui/form.ts";
import type { NotesApi } from "#test/notes/ui/Api.ts";

export function addLine({ notes }: NotesApi) {
	return form(notes.add, (note, { save }) => [note.title("New note"), note.notebook("Notebook", { Home: "Home", Work: "Work" }), save("Add note")]);
}
