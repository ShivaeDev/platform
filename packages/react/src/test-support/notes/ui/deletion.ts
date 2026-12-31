import { Schema } from "effect";
import { Command, Router, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { send } from "@shivaedev/client/ui/send.ts";
import { Note } from "#test/notes/Store.ts";
import type { NotesApi } from "#test/notes/ui/Api.ts";
import { NotesRoute } from "#test/notes/ui/Route.ts";

const Message = UiSchema.TaggedEnum({ Gone: {}, Pressed: {} });

export function deletion({ notes }: NotesApi) {
	function remove(id: number) {
		return send(
			notes.remove,
			{ id },
			{
				says: (removed) => ({
					action: { label: `Undo ${removed.title}`, runs: send(notes.restore, { note: removed }) },
					message: `Deleted ${removed.title}`,
				}),
			},
		).pipe(Command.match({ onFailure: () => Message.Gone(), onSuccess: () => Message.Gone() }));
	}
	return Html.component({ message: Message, model: Schema.Null, name: "DeleteNote", props: Schema.Struct({ note: Schema.toType(Note) }) }).make({
		init: () => null,
		update: {
			Gone: ($) => $.run(Router.push(NotesRoute, NotesRoute.List({ search: {} })).pipe(Command.asNoop)),
			Pressed: ($) => $.run(remove($.props.note.id)),
		},
		view: (h) => h.button.attr("type", "button").on("click", Message.Pressed()).children(`Delete ${h.props.note.title}`),
	});
}
