import { Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { send } from "@shivaedev/client/ui/send.ts";
import { Note } from "#test/notes/Store.ts";
import type { NotesApi } from "#test/notes/ui/Api.ts";
import { unheard } from "#test/notes/ui/unheard.ts";

const Message = UiSchema.TaggedEnum({ Pressed: {} });

export function clearText({ notes }: NotesApi) {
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
				const clears = send(
					notes.save,
					{ id, text: "", title, version },
					{
						rejections: {
							NoteLocked: ({ message }) => `${title} still has its text. ${message}`,
						},
						says: `Cleared the text of ${title}`,
					},
				);
				return $.run(clears.pipe(unheard));
			},
		},
		view: (h) => h.button.attr("type", "button").on("click", Message.Pressed()).children("Clear text"),
	});
}
