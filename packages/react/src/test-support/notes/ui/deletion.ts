import { Schema } from "effect";
import { Command, Router, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { sends } from "@shivaedev/client/ui/sends.ts";
import { Note } from "#test/notes/Store.ts";
import type { NotesApi } from "#test/notes/ui/Api.ts";
import { NotesRoute } from "#test/notes/ui/Route.ts";

const Message = UiSchema.TaggedEnum({ Gone: {}, Pressed: {} });

export function deletion({ notes }: NotesApi) {
	const remove = sends(notes.remove, {
		failures: { NotFound: "silent" },
		onFailure: () => Message.Gone(),
		onSuccess: () => Message.Gone(),
		says: (removed) => ({
			action: { label: `Undo ${removed.title}`, run: notes.restore.run({ note: removed }) },
			message: `Deleted ${removed.title}`,
		}),
	});
	return Html.component({ message: Message, model: Schema.Null, name: "DeleteNote", props: Schema.Struct({ note: Schema.toType(Note) }) }).make({
		init: () => null,
		update: {
			Gone: ($) => $.run(Router.push(NotesRoute, NotesRoute.List({ search: {} })).pipe(Command.asNoop)),
			Pressed: ($) => $.run(remove({ id: $.props.note.id })),
		},
		view: (h) => h.button.attr("type", "button").on("click", Message.Pressed()).children(`Delete ${h.props.note.title}`),
	});
}
