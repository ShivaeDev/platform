import { page } from "@shivaedev/client/ui/page.ts";
import { pageLink } from "@shivaedev/client/ui/pageLink.ts";

interface Linked {
	readonly href: () => string;
}

// The home links to the admin pages, as an app's own menu would. Each link is there only for whoever may open its page.
export function homePage(links: readonly (readonly [words: string, to: Linked])[]) {
	return page("/", {
		title: "Home",
		view: (h, { title }) =>
			h.main(
				h.h1(title),
				h.nav.attr("aria-label", "Admin pages").children(...links.map(([words, to]) => pageLink(h, to).children(`${words} at ${to.href()}`))),
			),
		who: "signedIn",
	});
}
