import { Schema } from "effect";
import { Head, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { live } from "@shivaedev/client/ui/live.ts";
import { sends } from "@shivaedev/client/ui/sends.ts";
import type { Note } from "#test/notes/Store.ts";
import type { NotesApi } from "#test/notes/ui/Api.ts";
import { addLine } from "#test/notes/ui/addLine.ts";
import { NotesRoute } from "#test/notes/ui/Route.ts";
import { shown } from "#test/notes/ui/shown.ts";

const Message = UiSchema.TaggedEnum({ Deleted: { id: Schema.Int } });

function line(h: Html.H<typeof Message.Type>, { id, notebook, title }: typeof Note.Type) {
	return h.li
		.key(`${id}`)
		.children(
			h.span(h.a.attr("href", NotesRoute.Note.href({ params: { noteId: id } })).children(title), ` in ${notebook}`),
			h.button.attr("type", "button").on("click", Message.Deleted({ id })).children(`Delete ${title}`),
		);
}

export function listPage(api: NotesApi) {
	const AddLine = addLine(api);
	const Mine = live(api.notes.list);
	const remove = sends(api.notes.remove, {
		says: (removed) => ({
			action: { done: "It is back.", label: `Undo ${removed.title}`, run: api.notes.restore.run({ note: removed }) },
			message: `Deleted ${removed.title}`,
		}),
	});
	return Html.component({
		message: Message,
		model: Schema.Null,
		name: "ListPage",
		reads: { mine: { provider: Mine, select: () => undefined } },
	}).make({
		head: () => [Head.title("Your notes")],
		init: () => null,
		update: { Deleted: ($, { id }) => $.run(remove({ id })) },
		view: (h) =>
			shown(h, h.reads.mine, (notes) =>
				h.main(h.h1("Your notes"), AddLine(h, {}), h.ul.attr("aria-label", "Notes").children(...notes.map((note) => line(h, note)))),
			),
	});
}
