import { Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { sends } from "@shivaedev/client/ui/sends.ts";
import { Note } from "#test/notes/Store.ts";
import type { NotesApi } from "#test/notes/ui/Api.ts";

const Message = UiSchema.TaggedEnum({ Pressed: {} });

export function clearText({ notes }: NotesApi) {
	const save = sends(notes.save, {
		failures: {
			NoteLocked: ({ message }, { title }) => ({ message: `${title} still has its text. ${message}` }),
			NoteSyncing: "silent",
			TitleTaken: "message",
		},
		says: ({ title }) => ({ message: `Cleared the text of ${title}` }),
	});
	return Html.component({
		message: Message,
		model: Schema.Null,
		name: "ClearText",
		props: Schema.Struct({ note: Schema.toType(Note) }),
	}).make({
		init: () => null,
		update: {
			Pressed: ($) => {
				const { id, title, version } = $.props.note;
				return $.run(save({ id, text: "", title, version }));
			},
		},
		view: (h) => h.button.attr("type", "button").on("click", Message.Pressed()).children("Clear text"),
	});
}
