import { backLink } from "@shivaedev/client/ui/backLink.ts";
import { page } from "@shivaedev/client/ui/page.ts";
import { send } from "@shivaedev/client/ui/send.ts";
import { form } from "@shivaedev/form/ui/form.ts";
import { Button } from "@shivaedev/kit/Button.ts";
import { AppRoute } from "#client/AppRoute.ts";
import { api } from "#client/api.ts";
import { NoteNumber } from "#modules/notes/model.ts";

const EditNote = form(api.notes.update, (note, { dirty, h, save }) => [
	note.title("Title"),
	save("Save note"),
	h.p
		.class("text-muted-foreground text-sm")
		.attr("aria-live", "polite")
		.children(dirty ? "Unsaved changes" : "All changes saved"),
]);

export const NotePage = page("/notes/:noteId", {
	params: { noteId: NoteNumber },
	queries: ({ params }) => ({ note: api.notes.get.query({ id: params.noteId }) }),
	title: "Edit note",
	view: (h, { goTo, note, refresh, refreshing, title }) =>
		h.main.class("mx-auto w-full max-w-2xl space-y-6 px-4 py-6 sm:px-6 sm:py-12").children(
			backLink(h, AppRoute.NotesPage).class("inline-block underline").children("Back"),
			h.h1.class("text-3xl font-semibold tracking-tight").children(title),
			Button(h, "Refresh", { disabled: refreshing, variant: "outline" }).on("click", refresh),
			h.div.class("bg-card rounded-lg border p-5 shadow-sm").children(EditNote(h, { props: note })),
			Button(h, "Delete note", {
				asks: { confirm: "Delete", description: "This cannot be undone.", title: "Delete this note?" },
				onDone: goTo(AppRoute.NotesPage.href(), { instead: true }),
				runs: send(api.notes.delete, { id: note.id, version: note.version }),
				variant: "outline",
			}),
		),
	who: "signedIn",
});
