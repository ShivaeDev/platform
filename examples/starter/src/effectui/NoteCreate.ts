import { Schema } from "effect";
import { Component, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import type { NotesClient } from "#effectui/client.ts";
import { saveForm } from "#effectui/saveForm.ts";
import { buttonClass, labelled } from "#effectui/ui.ts";
import { Note } from "#modules/notes/model.ts";

export function noteCreate(notes: NotesClient) {
	const create = saveForm("CreateNote", notes.create, { fields: { title: Note.fields.title }, input: ({ title }) => ({ title }), startsOver: true });
	return Html.component({
		message: UiSchema.TaggedEnum({ Created: { title: Schema.String } }),
		model: Schema.Struct({ created: Schema.NullOr(Schema.String) }),
		name: "NoteCreate",
	})
		.make({
			init: () => ({ created: null }),
			update: { Created: ($, { title }) => $.set({ created: title }) },
			view: (h, { created }) =>
				create.Form(h, {
					onEmit: { Saved: ({ value }) => ({ _tag: "Created", title: value.title }) as const },
					props: { fixed: null, values: EMPTY },
					view: (form) =>
						form.root(h.form.class("space-y-3")).children(
							h.div.class("flex flex-col gap-3 sm:flex-row").children(
								labelled(h, form, { field: "title", label: "New note", placeholder: "Something to remember" }),
								h.button
									.class(buttonClass("default", "sm:mt-7"))
									.disabled(form.saving)
									.children(form.saving ? "Adding…" : "Add note"),
							),
							h.p
								.attr("aria-live", "polite")
								.class("text-muted-foreground text-sm")
								.children(created === null ? "Notes are saved to PostgreSQL." : `Added ${created}`),
						),
				}),
		})
		.pipe(Component.provide(create.layer));
}

const EMPTY = { title: "" };
