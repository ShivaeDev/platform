import { Schema } from "effect";
import { Command, Component, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { sends } from "@shivaedev/client/adapters/sends.ts";
import { failureWords } from "@shivaedev/client/ui/failureWords.ts";
import type { NotesApi } from "#test/notes/ui/Api.ts";
import { textField } from "#test/notes/ui/textField.ts";

const Message = UiSchema.TaggedEnum({
	Added: { title: Schema.String },
	Refused: { why: Schema.String },
	Submitted: {},
	Typed: { value: Schema.String },
});

export function addLine({ notes }: NotesApi) {
	class Add extends Command.Service<Add>()("notes/Add", {
		args: { items: Schema.Tuple([]), notebook: Schema.Literal("Home"), title: Schema.String },
		success: Message,
	}) {
		static readonly layer = this.toLayer(
			sends(notes.add, {
				onFailure: (cause) => Message.Refused({ why: failureWords(cause) }),
				onSuccess: ({ title }) => Message.Added({ title }),
			}),
		);
	}
	return Html.component({
		message: Message,
		model: Schema.Struct({ saving: Schema.Boolean, says: Schema.String, title: Schema.String }),
		name: "NewNote",
	})
		.make({
			init: () => ({ saving: false, says: "", title: "" }),
			update: {
				Added: ($, { title }) => $.set({ saving: false, says: `Added ${title} to Home`, title: "" }),
				Refused: ($, { why }) => $.evolve({ saving: false, says: why }),
				Submitted: ($) =>
					$.model.saving ? $.model : $.evolve({ saving: true, says: "Adding…" }).run(Add.make({ items: [], notebook: "Home", title: $.model.title })),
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
		})
		.pipe(Component.provide(Add.layer));
}
