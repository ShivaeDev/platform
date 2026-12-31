import { form } from "@shivaedev/form/ui/form.ts";
import type { NotesApi } from "#test/notes/ui/Api.ts";

export function addLine({ notes }: NotesApi) {
	return form(notes.add, (note, { h, save, saved }) => [
		note.title("New note"),
		note.notebook("Notebook", { Home: "Home", Work: "Work" }),
		save("Add note"),
		h.p.attr("aria-live", "polite").children(saved !== null && `Added ${saved.title} to ${saved.notebook}`),
	]);
}
