import { Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { failureWords } from "@shivaedev/client/ui/failureWords.ts";
import { sends } from "@shivaedev/client/ui/sends.ts";
import type { NotesApi } from "#test/notes/ui/Api.ts";
import { textField } from "#test/notes/ui/textField.ts";

const Message = UiSchema.TaggedEnum({
	Added: { title: Schema.String },
	Refused: { why: Schema.String },
	Submitted: {},
	Typed: { value: Schema.String },
});

export function addLine({ notes }: NotesApi) {
	const add = sends(notes.add, {
		onFailure: (cause) => Message.Refused({ why: failureWords(cause) }),
		onSuccess: ({ title }) => Message.Added({ title }),
		silent: true,
	});
	return Html.component({
		message: Message,
		model: Schema.Struct({ saving: Schema.Boolean, says: Schema.String, title: Schema.String }),
		name: "NewNote",
	}).make({
		init: () => ({ saving: false, says: "", title: "" }),
		update: {
			Added: ($, { title }) => $.set({ saving: false, says: `Added ${title} to Home`, title: "" }),
			Refused: ($, { why }) => $.evolve({ saving: false, says: why }),
			Submitted: ($) =>
				$.model.saving ? $.model : $.evolve({ saving: true, says: "Adding…" }).run(add({ items: [], notebook: "Home", title: $.model.title })),
			Typed: ($, { value }) => $.evolve({ title: value }),
		},
		view: (h, { saving, says, title }) =>
			h.form
				.attr("aria-label", "New note")
				.on("submit", Message.Submitted())
				.children(
					textField(h, { id: h.id("title"), label: "New note", onInput: (value) => Message.Typed({ value }), value: title }),
					h.button.attr("type", "submit").disabled(saving).children("Add note"),
					h.p.attrs({ "aria-busy": `${saving}`, "aria-live": "polite" }).children(says),
				),
	});
}
