import { page } from "@shivaedev/client/ui/page.ts";
import { queryView } from "@shivaedev/client/ui/queryView.ts";
import { ReadEverything } from "#test/notes/ReadEverything.ts";
import type { NotesApi } from "#test/notes/ui/Api.ts";
import { notebookList } from "#test/notes/ui/notebookList.ts";

export const AccountPage = page("/account", {
	title: "Your account",
	view: (h, { session }) => h.main(h.h1("Your account"), h.output.attr("aria-label", "Signed in as").children(session.user.name)),
	who: "signedIn",
});

export const FiguresPage = page("/about/figures", { title: "Notes per person", view: (h) => h.main(h.h1("Notes per person")), who: ReadEverything });

export const MissingPage = page("/*", { title: "There is no page here", view: (h) => h.h1("There is no page here"), who: "anybody" });

export function notebooksPage({ notes }: NotesApi) {
	return page("/notebooks", {
		queries: () => ({ mine: notes.list.query() }),
		title: "Your notebooks",
		view: (h, { mine }) => h.main(h.h1("Your notebooks"), notebookList(h, mine)),
		who: "signedIn",
	});
}

export function everythingPage({ notes }: NotesApi) {
	const Total = queryView({
		name: "Total",
		queries: () => ({ all: notes.everything.query() }),
		view: (_, { all }) => `${all.length} notes`,
	});
	return page("/everything", {
		queries: () => ({ all: notes.everything.query() }),
		title: "Everybody's notes",
		view: (h, { all }) =>
			h.main(
				h.h1("Everybody's notes"),
				h.ul.attr("aria-label", "Notes").children(...all.map(({ id, title }) => h.li.key(`${id}`).children(h.span(title)))),
				h.section.attr("aria-label", "Total").children(Total(h, {})),
			),
		who: ReadEverything,
	});
}
