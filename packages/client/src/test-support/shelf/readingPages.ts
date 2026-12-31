import { Schema } from "effect";
import { deleteBook } from "#test/shelf/deleteBook.ts";
import { ReadLoans } from "#test/shelf/ReadLoans.ts";
import { ShelfRoute, Words } from "#test/shelf/Route.ts";
import type { ShelfServer } from "#test/shelf/server.ts";
import { backLink } from "#ui/backLink.ts";
import { frame } from "#ui/frame.ts";
import { onDemand } from "#ui/onDemand.ts";
import { page } from "#ui/page.ts";
import { pageLink } from "#ui/pageLink.ts";
import { queryView } from "#ui/queryView.ts";

interface OnShelf {
	readonly params: { readonly shelf: string };
}

const shelfFrame = frame((h, inside, { params }: OnShelf) =>
	h.main(
		h.h1(`Shelf ${params.shelf}`),
		h.input.attr("aria-label", "Note"),
		h.a.attr("href", ShelfRoute.ReadersPage.href({ params })).children("Its readers"),
		inside,
	),
);

export function readingPages(server: ShelfServer) {
	const { code, reads } = server;
	const DeleteBook = deleteBook(server);
	const Loans = queryView({
		name: "Loans",
		queries: () => ({ words: reads("loans") }),
		view: (h, { words }) => h.p(words),
		who: ReadLoans,
	});
	const Late = queryView({
		name: "Late",
		queries: () => ({ words: reads("late books") }),
		view: (h, { words }) => h.p(words),
		who: ReadLoans,
	});
	const shelf = { params: { shelf: Schema.String } };
	return {
		BookPage: page("/books/:name", {
			missing: { message: "Look for another.", title: "No such book" },
			params: { name: Schema.String },
			queries: ({ params }) => ({ words: reads(params.name) }),
			title: ({ words }) => words,
			view: (h, { goTo, params, refresh, title }) =>
				h.main(
					h.h1(title),
					h.input.attr("aria-label", "Note"),
					h.button.on("click", refresh).children("Refresh"),
					DeleteBook(h, { onEmit: { Deleted: () => goTo(ShelfRoute.HomePage.href(), { instead: true }) }, props: params }),
					backLink(h, ShelfRoute.BooksPage).children("Back to the books"),
					...["one", "two", "three", "lost"].map((name) => h.a.attr("href", ShelfRoute.BookPage.href({ params: { name } })).children(`Book ${name}`)),
				),
			who: "signedIn",
		}),
		DeskPage: page("/desk", {
			title: "Your desk",
			view: (h, { title }) => [h.h1(title), Loans(h, {}), Late(h, {}), h.input.attr("aria-label", "Note")],
			who: "signedIn",
		}),
		HomePage: page("/", {
			queries: ({ search }) => ({ words: reads(`home ${search.filter ?? "all"}`) }),
			search: { filter: Words },
			title: "Your books",
			view: (h, { title, words }) =>
				h.main(h.h1(title), h.p(words), h.a.attr("href", ShelfRoute.HomePage.href({ search: { filter: "new" } })).children("Only new ones")),
			who: "signedIn",
		}),
		LatePage: onDemand({
			load: code,
			page: () => page("/late", { title: "Late", view: (h, { title }) => h.main(h.h1(title)), who: "signedIn" }),
			path: "/late",
			who: "signedIn",
		}),
		LoansPage: page("/loans", {
			queries: () => ({ words: reads("loans") }),
			title: ({ words }) => words,
			view: (h, { title }) => h.main(h.h1(title)),
			who: ReadLoans,
		}),
		ReadersPage: page("/shelves/:shelf/readers", {
			...shelf,
			frame: shelfFrame,
			queries: ({ params }) => ({ words: reads(`readers of ${params.shelf}`) }),
			title: "Readers",
			view: (h, { words }) => h.p(words),
			who: "signedIn",
		}),
		SearchPage: page("/search", {
			queries: ({ search }) => ({ words: search.q === undefined ? null : reads(`search ${search.q}`) }),
			search: { q: Words },
			title: "Search",
			view: (h, { goTo, search, title, words }) =>
				h.main(
					h.h1(title),
					backLink(h, ShelfRoute.HomePage).children("Leave the search"),
					h.input
						.attr("aria-label", "Words")
						.value(search.q ?? "")
						.on("input", ({ value }) => goTo(ShelfRoute.SearchPage.href({ search: { q: value || undefined } }))),
					h.input.attr("aria-label", "Note"),
					h.nav
						.attr("aria-label", "Often asked")
						.children(...["tea", "rice"].map((q) => pageLink(h, ShelfRoute.SearchPage, { search: { q } }).children(`About ${q}`))),
					h.p(words ?? "Nothing asked"),
				),
			who: "signedIn",
		}),
		ShelfPage: page("/shelves/:shelf", {
			...shelf,
			frame: shelfFrame,
			queries: ({ params }) => ({ words: reads(`shelf ${params.shelf}`) }),
			title: ({ params }) => `Shelf ${params.shelf}`,
			view: (h, { words }) => h.p(words),
			who: "signedIn",
		}),
	};
}
