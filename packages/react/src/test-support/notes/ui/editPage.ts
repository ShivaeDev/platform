import { Schema } from "effect";
import type { Html } from "effect/ui/html";
import { page } from "@shivaedev/client/ui/page.ts";
import { queryView } from "@shivaedev/client/ui/queryView.ts";
import { form } from "@shivaedev/form/ui/form.ts";
import { bars } from "#test/notes/bars.ts";
import type { Note } from "#test/notes/Store.ts";
import type { NotesApi } from "#test/notes/ui/Api.ts";
import { clearText } from "#test/notes/ui/clearText.ts";
import { deletion } from "#test/notes/ui/deletion.ts";
import { NotesRoute } from "#test/notes/ui/Route.ts";

function editor({ notes }: NotesApi) {
	return form(notes.save, (note, { dirty, h, save }) => [
		note.title("Title"),
		note.text("Text"),
		save("Save", "Save"),
		h.p.attr("aria-live", "polite").children(dirty ? "Unsaved changes" : "All changes saved"),
	]);
}

function chart<Msg>(h: Html.H<Msg>, text: string) {
	const drawn = bars(text);
	return drawn !== undefined && h.figure.attr("aria-label", "Chart").children(drawn);
}

function sameNotebook({ notes }: NotesApi) {
	return queryView({
		name: "SameNotebook",
		queries: (_: { readonly note: Note }) => ({ mine: notes.list.query() }),
		view: (_, { mine, note }) =>
			mine
				.filter(({ id, notebook }) => id !== note.id && notebook === note.notebook)
				.map(({ title }) => title)
				.join(", "),
	});
}

export function editPage(api: NotesApi) {
	const ClearText = clearText(api);
	const DeleteNote = deletion(api);
	const Editor = editor(api);
	const SameNotebook = sameNotebook(api);
	return page("/notes/:noteId", {
		params: { noteId: Schema.NumberFromString },
		queries: ({ params }) => ({ note: api.notes.get.query({ id: params.noteId }) }),
		rejections: { NoteLocked: ({ message }) => ({ message: `${message} Ask bob.` }), NoteSyncing: "message" },
		search: { from: Schema.optional(Schema.String) },
		title: "Note",
		view: (h, { note, refresh, refreshing }) =>
			h.main(
				h.h1(note.title),
				h.button.attr("type", "button").disabled(refreshing).on("click", refresh).children("Refresh"),
				Editor(h, { key: "editor", props: note }),
				ClearText(h, { props: { note } }),
				DeleteNote(h, { props: { note } }),
				chart(h, note.text),
				h.section.attr("aria-label", "Same notebook").children(SameNotebook(h, { props: { note } })),
				h.a.attr("href", NotesRoute.Note.href({ params: { noteId: note.id + 1 } })).children("Next note"),
			),
		who: "signedIn",
	});
}
