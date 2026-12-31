import { Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { page } from "@shivaedev/client/ui/page.ts";
import { sends } from "@shivaedev/client/ui/sends.ts";
import { Note } from "#test/notes/Store.ts";
import type { NotesApi } from "#test/notes/ui/Api.ts";
import { addLine } from "#test/notes/ui/addLine.ts";
import { NotesRoute } from "#test/notes/ui/Route.ts";

const Message = UiSchema.TaggedEnum({ Deleted: {} });

function line({ notes }: NotesApi) {
	const remove = sends(notes.remove, {
		says: (removed) => ({
			action: { done: "It is back.", label: `Undo ${removed.title}`, run: notes.restore.run({ note: removed }) },
			message: `Deleted ${removed.title}`,
		}),
	});
	return Html.component({ message: Message, model: Schema.Null, name: "NoteLine", props: Schema.Struct({ note: Schema.toType(Note) }) }).make({
		init: () => null,
		update: ($) => $.run(remove({ id: $.props.note.id })),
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
		title: "Your notes",
		view: (h, { mine }) =>
			h.main(
				h.h1("Your notes"),
				h.section.attr("aria-label", "New note").children(AddLine(h, { props: { items: [], notebook: "Home" } })),
				h.ul.attr("aria-label", "Notes").children(...mine.map((note) => Line(h, { key: `${note.id}`, props: { note } }))),
			),
		who: "signedIn",
	});
}
