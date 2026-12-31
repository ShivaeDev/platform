import { identity, Schema } from "effect";
import { Command, Router } from "effect/ui";
import { page } from "@shivaedev/client/ui/page.ts";
import type { NotesApi } from "#test/notes/ui/Api.ts";
import { NotesRoute } from "#test/notes/ui/Route.ts";
import { textField } from "#test/notes/ui/textField.ts";

export function findPage({ notes }: NotesApi) {
	return page("/find", {
		queries: ({ search, typed }) => ({ found: notes.find.query({ text: typed ?? search.text ?? "" }) }),
		search: { text: Schema.optional(Schema.String) },
		// Another address asks for something else than what she typed.
		starts: ({ search, set }, before) => search.text !== before?.search.text && set({ typed: null }),
		state: { typed: identity<string | null>(null) },
		title: "Find a note",
		view: (h, { found, search, set, title, typed }) => {
			const text = typed ?? search.text ?? "";
			const picksMilk = Router.patchSearch(NotesRoute, NotesRoute.Find({ search }), { text: "milk" }).pipe(Command.asNoop);
			return h.main(
				h.h1(title),
				textField(h, { id: h.id("text"), label: "Find", onInput: (value) => set({ typed: value }), value: text }),
				h.a
					.attr("href", NotesRoute.Find.href({ search: { text: "milk" } }))
					.on("click", set({}, picksMilk), { preventDefault: true })
					.children("Milk"),
				h.ul.attr("aria-label", "Notes").children(...found.map((note) => h.li.key(`${note.id}`).children(h.span(note.title)))),
			);
		},
		who: "signedIn",
	});
}
