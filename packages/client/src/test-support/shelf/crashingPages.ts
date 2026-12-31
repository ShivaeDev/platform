import { ShelfRoute } from "#test/shelf/Route.ts";
import { page } from "#ui/page.ts";
import { pageLink } from "#ui/pageLink.ts";

function crash(where: string): never {
	throw new Error(`The ${where} crashed`);
}

export const crashingPages = {
	CrashingFramePage: page("/crashes/frame", { frame: () => crash("frame"), title: "Frame", view: (h) => h.p("Inside"), who: "signedIn" }),
	CrashingLinkPage: page("/crashes/link", {
		title: "One bad link",
		view: (h, { title }) => h.main(h.h1(title), pageLink(h, ShelfRoute.LoansPage, { current: () => crash("link") }).children("Bad link")),
		who: "signedIn",
	}),
	CrashingQueriesPage: page("/crashes/queries", { queries: () => crash("queries"), title: "Queries", view: (h) => h.p("Inside"), who: "signedIn" }),
	CrashingTitlePage: page("/crashes/title", { title: () => crash("title"), view: (h) => h.p("Inside"), who: "signedIn" }),
};
