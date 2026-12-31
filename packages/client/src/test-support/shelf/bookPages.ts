import { ShelfRoute, Words } from "#test/shelf/Route.ts";
import { page } from "#ui/page.ts";

// A list whose open row stands in the address, and a form that leads to what it saved.
export const bookPages = {
	BooksPage: page("/books", {
		search: { open: Words },
		title: "All books",
		view: (h, { goTo, search, title }) =>
			h.main(
				h.h1(title),
				h.a.attr("href", ShelfRoute.BooksPage.href({ search: { open: "one" } })).children("Open one"),
				h.a.attr("href", ShelfRoute.NewBookPage.href()).children("Add a book"),
				search.open !== undefined
					&& h.section.attr("aria-label", "Opened").children(search.open, h.button.on("click", goTo(ShelfRoute.BooksPage.href())).children("Close")),
			),
		who: "signedIn",
	}),
	NewBookPage: page("/books/new", {
		title: "New book",
		view: (h, { goTo, title }) =>
			h.main(h.h1(title), h.button.on("click", goTo(ShelfRoute.BookPage.href({ params: { name: "saved" } }), { instead: true })).children("Save")),
		who: "signedIn",
	}),
};
