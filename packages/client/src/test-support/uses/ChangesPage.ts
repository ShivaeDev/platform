// Meander's CMS: cms/src/client/routes/RecentChangesPage.tsx. Each page that was loaded stays live. (There it loads the next one on scroll.)
import { identity } from "effect";
import { page } from "@shivaedev/client/ui/page.ts";
import { Button } from "@shivaedev/kit/Button.ts";
import { api } from "#test/uses/api/api.ts";

export const ChangesPage = page("/changes", {
	queries: ({ cursors }) => ({ pages: cursors.map((after) => api.changesets.recent.query(after === null ? {} : { after })) }),
	state: { cursors: identity<readonly (number | null)[]>([null]) },
	title: "Recently changed",
	view: (h, { pages, refreshing, set, title }) =>
		h.main(
			h.h1(title),
			h.ol.attr("aria-label", "Changes").children(...pages.flatMap(({ items }) => items).map(({ id, words }) => h.li.key(`${id}`).children(words))),
			pages.at(-1)?.next !== null
				&& Button(h, "Show more", { disabled: refreshing }).on("click", set({ cursors: [null, ...pages.map(({ next }) => next)] })),
		),
	who: "signedIn",
});
