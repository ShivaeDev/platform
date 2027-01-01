import { page } from "@shivaedev/client/ui/page.ts";
import { form } from "@shivaedev/form/ui/form.ts";
import { Badge } from "@shivaedev/kit/Badge.ts";
import { Button } from "@shivaedev/kit/Button.ts";
import { Card } from "@shivaedev/kit/Card.ts";
import { Table } from "@shivaedev/table/Table.ts";
import { AppRoute } from "#client/AppRoute.ts";
import { api } from "#client/api.ts";

const NewNote = form(api.notes.create, (note, { row, save }) => [
	row(note.title("New note", { placeholder: "Something to remember" }), save("Add note")),
]);

export const NotesPage = page("/notes", {
	queries: () => ({ notes: api.notes.list.query() }),
	title: "Notes",
	view: (h, { notes, refresh, refreshing, title: heading }) =>
		h.main.class("mx-auto w-full max-w-2xl space-y-8 px-4 py-6 sm:px-6 sm:py-12").children(
			h.header
				.class("space-y-2")
				.children(
					h.p.class("text-muted-foreground text-sm font-medium").children("Your first app"),
					h.h1.class("text-3xl font-semibold tracking-tight").children(heading),
					h.p.class("text-muted-foreground").children("A small place for things worth keeping."),
				),
			Card(h, "Add a note").children(
				NewNote(h, { says: ({ title }) => `Added ${title}` }),
				h.p.class("text-muted-foreground text-sm").children("Notes are saved to your account."),
			),
			Card(h, "Saved notes", {
				action: Button(h, "Refresh", { disabled: refreshing, variant: "outline" }).on("click", refresh),
			}).children(
				Table(h, notes, { empty: "No notes yet. Add your first one above.", label: "Saved notes" }, (columns) => [
					columns.title("Title", (title, { id }) =>
						h.a
							.class("underline")
							.attr("href", AppRoute.NotePage.href({ params: { noteId: id } }))
							.children(title),
					),
					columns.wordCount("Words", (count) => Badge(h, `${count} ${count === 1 ? "word" : "words"}`, { variant: "secondary" }), {
						none: "Counting words…",
					}),
				]),
			),
		),
	who: "signedIn",
});
