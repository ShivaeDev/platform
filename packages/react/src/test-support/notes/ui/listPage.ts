import { Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { page } from "@shivaedev/client/ui/page.ts";
import { send } from "@shivaedev/client/ui/send.ts";
import { Note } from "#test/notes/Store.ts";
import type { NotesApi } from "#test/notes/ui/Api.ts";
import { addLine } from "#test/notes/ui/addLine.ts";
import { NotesRoute } from "#test/notes/ui/Route.ts";
import { unheard } from "#test/notes/ui/unheard.ts";

const Message = UiSchema.TaggedEnum({ Deleted: {} });

function line({ notes }: NotesApi) {
	function remove(id: number) {
		return send(
			notes.remove,
			{ id },
			{
				says: (removed) => ({
					action: { label: `Undo ${removed.title}`, runs: send(notes.restore, { note: removed }, { says: "It is back." }) },
					message: `Deleted ${removed.title}`,
				}),
			},
		).pipe(unheard);
	}
	return Html.component({ message: Message, model: Schema.Null, name: "NoteLine", props: Schema.Struct({ note: Schema.toType(Note) }) }).make({
		init: () => null,
		update: ($) => $.run(remove($.props.note.id)),
		view: (h) => {
			const { id, notebook, title } = h.props.note;
			return h.li(
				h.span(h.a.attr("href", NotesRoute.Note.href({ params: { noteId: id } })).children(title), ` in ${notebook}`),
				h.button.attr("type", "button").on("click", Message.Deleted()).children(`Delete ${title}`),
			);
		},
	});
}

export function listPage(api: NotesApi) {
	const AddLine = addLine(api);
	const Line = line(api);
	return page("/", {
		queries: () => ({ mine: api.notes.list.query() }),
		search: { from: Schema.optional(Schema.String) },
		state: { added: "" },
		title: "Your notes",
		view: (h, { added, mine, set }) =>
			h.main(
				h.h1("Your notes"),
				h.section
					.attr("aria-label", "New note")
					.children(
						AddLine(h, { items: [], notebook: "Home", onDone: ({ notebook, title }) => set({ added: `Added ${title} to ${notebook}` }) }),
						h.p.attr("aria-live", "polite").children(added),
					),
				h.ul.attr("aria-label", "Notes").children(...mine.map((note) => Line(h, { key: `${note.id}`, props: { note } }))),
			),
		who: "signedIn",
	});
}
