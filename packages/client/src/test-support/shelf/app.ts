import type { Html } from "effect/ui/html";
import type { Auth } from "#Auth.ts";
import { bookPages } from "#test/shelf/bookPages.ts";
import { crashingPages } from "#test/shelf/crashingPages.ts";
import { guestbook } from "#test/shelf/guestbook.ts";
import { openSocket } from "#test/shelf/openSocket.ts";
import { plainPages } from "#test/shelf/plainPages.ts";
import { ShelfRoute } from "#test/shelf/Route.ts";
import { readingPages } from "#test/shelf/readingPages.ts";
import type { ShelfServer } from "#test/shelf/server.ts";
import { connect } from "#ui/connect.ts";
import { pageLink } from "#ui/pageLink.ts";
import { sessionApp } from "#ui/sessionApp.ts";

function menu<M>(h: Html.H<M>) {
	return h.nav
		.attr("aria-label", "Main")
		.children(
			pageLink(h, ShelfRoute.HomePage).children("Your books"),
			pageLink(h, ShelfRoute.BooksPage).children("All books"),
			pageLink(h, ShelfRoute.SearchPage).children("Search"),
			pageLink(h, ShelfRoute.LoansPage).children("Loans"),
		);
}

export function shelfApp(auth: Auth, server: ShelfServer) {
	return sessionApp(ShelfRoute, {
		auth,
		client: connect({}, { url: "http://shelf.test/rpc", webSocketConstructor: openSocket }).client,
		pages: { ...bookPages, ...crashingPages, ...plainPages, ...readingPages(server), GuestbookPage: guestbook(server, auth) },
		shell: (h, shown) => h.div(menu(h), shown),
	});
}
