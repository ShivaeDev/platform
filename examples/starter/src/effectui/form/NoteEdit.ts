import { Schema } from "effect";
import { Command, Router, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { form } from "#effectui/form/form.ts";
import type { NotesClient } from "#effectui/client.ts";
import { noteDelete } from "#effectui/NoteDelete.ts";
import type { noteQuery } from "#effectui/NotePage.ts";
import { AppRoute } from "#effectui/routes.ts";
import { buttonClass, page } from "#effectui/ui.ts";
import { Note } from "#modules/notes/model.ts";

const Navigation = Router.navigable(AppRoute);
const Message = UiSchema.TaggedEnum({ ClickedRefresh: {}, Deleted: {} });

export const noteForm = (notes: NotesClient) =>
	form(notes.update, (note, { dirty, hint, save }) => [
		note.title("Title"),
		save("Save note"),
		hint(dirty ? "Unsaved changes" : "All changes saved"),
	]);

export function noteEdit(notes: NotesClient, refresh: ReturnType<typeof noteQuery>["refresh"]) {
	const NoteDelete = noteDelete(notes);
	const NoteForm = noteForm(notes);
	return Html.component({
		message: Message,
		model: Schema.Null,
		name: "NoteEdit",
		props: Schema.Struct({ note: Schema.toType(Note.json), refreshing: Schema.Boolean }),
	}).make({
		init: () => null,
		update: {
			ClickedRefresh: ($) => $.run(refresh($.props.note.id)),
			Deleted: ($) => $.run(Navigation.Notes.push().pipe(Command.asNoop)),
		},
		view: (h) => {
			const { note, refreshing } = h.props;
			return h.main.class(page, "space-y-6").children(
				h.a.attr("href", AppRoute.Notes.href()).class("underline").children("Back to notes"),
				h.h1.class("text-3xl font-semibold tracking-tight").children("Edit note"),
				h.button.class(buttonClass("outline")).disabled(refreshing).on("click", Message.ClickedRefresh()).children("Refresh"),
				NoteForm(h, {
					props: note,
					slots: { end: NoteDelete(h, { onEmit: { Deleted: () => Message.Deleted() }, props: { note, saving: false } }) },
				}),
			);
		},
	});
}
