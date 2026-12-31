import { Schema } from "effect";
import { Command, Component, Router, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import type { NotesClient } from "#effectui/client.ts";
import type { noteQuery } from "#effectui/NotePage.ts";
import { noteDelete } from "#effectui/NoteDelete.ts";
import { AppRoute } from "#effectui/routes.ts";
import { editForm } from "#effectui/infer/formFor.ts";
import { buttonClass, page } from "#effectui/ui.ts";
import { Note } from "#modules/notes/model.ts";

const Navigation = Router.navigable(AppRoute);
const Message = UiSchema.TaggedEnum({ ClickedRefresh: {}, Deleted: {} });

export function noteEdit(notes: NotesClient, refresh: ReturnType<typeof noteQuery>["refresh"]) {
	const NoteDelete = noteDelete(notes);
	const edit = editForm(notes.update);
	return Html.component({
		message: Message,
		model: Schema.Null,
		name: "NoteEdit",
		props: Schema.Struct({ note: Schema.toType(Note.json), refreshing: Schema.Boolean }),
	})
		.make({
			init: () => null,
			update: {
				ClickedRefresh: ($) => $.run(refresh($.props.note.id)),
				Deleted: ($) => $.run(Navigation.Notes.push().pipe(Command.asNoop)),
			},
			view: (h) => {
				const { note, refreshing } = h.props;
				return edit.show(h, {
					row: note,
					view: (ui, form) =>
						h.main.class(page, "space-y-6").children(
							h.a.attr("href", AppRoute.Notes.href()).class("underline").children("Back to notes"),
							h.h1.class("text-3xl font-semibold tracking-tight").children("Edit note"),
							h.button.class(buttonClass("outline")).disabled(refreshing).on("click", Message.ClickedRefresh()).children("Refresh"),
							form.$.root(h.form.class("bg-card space-y-4 rounded-lg border p-5 shadow-sm")).children(
								form.title("Title"),
								ui.save(form.$, "Save note", "Saving…"),
								h.p
									.attr("aria-live", "polite")
									.class("text-muted-foreground text-sm")
									.children(form.$.dirty ? "Unsaved changes" : "All changes saved"),
							),
							NoteDelete(h, { onEmit: { Deleted: () => Message.Deleted() }, props: { note, saving: form.$.saving } }),
						),
				});
			},
		})
		.pipe(Component.provide(edit.layer));
}
