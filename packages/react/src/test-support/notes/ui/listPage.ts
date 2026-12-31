import { Schema } from "effect";
import { Command, Component, Head, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { sends } from "@shivaedev/client/adapters/sends.ts";
import { live } from "@shivaedev/client/ui/live.ts";
import type { Note } from "#test/notes/Store.ts";
import type { NotesApi } from "#test/notes/ui/Api.ts";
import { addLine } from "#test/notes/ui/addLine.ts";
import { NotesRoute } from "#test/notes/ui/Route.ts";
import { shown } from "#test/notes/ui/shown.ts";

const Message = UiSchema.TaggedEnum({ Answered: {}, Deleted: { id: Schema.Int } });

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
	class Remove extends Command.Service<Remove>()("notes/Remove", { args: { id: Schema.Int }, success: Message }) {
		static readonly layer = this.toLayer(sends(api.notes.remove, { onFailure: () => Message.Answered(), onSuccess: () => Message.Answered() }));
	}
	return Html.component({
		message: Message,
		model: Schema.Null,
		name: "ListPage",
		reads: { mine: { provider: Mine, select: () => undefined } },
	})
		.make({
			head: () => [Head.title("Your notes")],
			init: () => null,
			update: { Answered: ($) => $.model, Deleted: ($, { id }) => $.run(Remove.make({ id })) },
			view: (h) =>
				shown(h, h.reads.mine, (notes) =>
					h.main(h.h1("Your notes"), AddLine(h, {}), h.ul.attr("aria-label", "Notes").children(...notes.map((note) => line(h, note)))),
				),
		})
		.pipe(Component.provide(Remove.layer));
}
