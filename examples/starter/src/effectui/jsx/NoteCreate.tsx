/* @jsxImportSource #jsx */
import { Schema } from "effect";
import { Component, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import type { NotesClient } from "#effectui/client.ts";
import { jsxTags } from "#effectui/jsx/runtime.ts";
import { TextField } from "#effectui/jsx/TextField.tsx";
import { saveForm } from "#effectui/saveForm.ts";
import { buttonClass } from "#effectui/ui.ts";
import { Note } from "#modules/notes/model.ts";

const Created = UiSchema.TaggedEnum({ Created: { title: Schema.String } });

export function noteCreate(notes: NotesClient) {
	const create = saveForm("CreateNote", notes.create, { fields: { title: Note.fields.title }, input: ({ title }) => ({ title }), startsOver: true });
	return Html.component({ message: Created, model: Schema.Struct({ created: Schema.NullOr(Schema.String) }), name: "NoteCreate" })
		.make({
			init: () => ({ created: null }),
			update: { Created: ($, { title }) => $.set({ created: title }) },
			view: (h, { created }) => {
				const ui = jsxTags(h);
				return create.Form(h, {
					onEmit: { Saved: ({ value }) => Created.Created({ title: value.title }) },
					props: { fixed: null, values: EMPTY },
					view: (form) => (
						<ui.form class="space-y-3" part={form.root}>
							<ui.div class="flex flex-col gap-3 sm:flex-row">
								<TextField field="title" form={form} label="New note" placeholder="Something to remember" ui={ui} />
								<ui.button class={buttonClass("default", "sm:mt-7")} disabled={form.saving}>
									{form.saving ? "Adding…" : "Add note"}
								</ui.button>
							</ui.div>
							<ui.p aria-live="polite" class="text-muted-foreground text-sm">
								{created === null ? "Notes are saved to PostgreSQL." : `Added ${created}`}
							</ui.p>
						</ui.form>
					),
				});
			},
		})
		.pipe(Component.provide(create.layer));
}

const EMPTY = { title: "" };
