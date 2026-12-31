import { page } from "@shivaedev/client/ui/page.ts";
import type { NotesApi } from "#test/notes/ui/Api.ts";

export function helpPage({ notes }: NotesApi) {
	return page("/help", {
		queries: () => ({ mine: notes.list.query() }),
		title: "How it works",
		view: (h, { mine, title }) => h.main(h.h1(title), h.p(`You have ${mine.length} notes.`)),
		who: "signedIn",
	});
}

export const VisitorsHelpPage = page("/help", {
	title: "How it works",
	view: (h, { title }) => h.main(h.h1(title), h.p("Sign in to see your notes.")),
	who: "anybody",
});
