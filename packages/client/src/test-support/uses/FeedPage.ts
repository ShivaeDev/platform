// Meander's CMS: cms/src/client/routes/RecentChangesPage.tsx. The end of the list loads the next page when it comes into sight.
import { identity } from "effect";
import { Mount } from "effect/ui";
import { page } from "@shivaedev/client/ui/page.ts";
import { api } from "#test/uses/api/api.ts";
import { appears } from "#test/uses/appears.ts";

export const FeedPage = page("/feed", {
	queries: ({ cursors }) => ({ pages: cursors.map((after) => api.changesets.recent.query(after === null ? {} : { after })) }),
	state: { cursors: identity<readonly (number | null)[]>([null]) },
	title: "Recently changed",
	view: (h, { pages, refreshing, set, title }) => {
		const after = pages.at(-1)?.next ?? null;
		return h.main(
			h.h1(title),
			h.ol.attr("aria-label", "Changes").children(...pages.flatMap(({ items }) => items).map(({ id, words }) => h.li.key(`${id}`).children(words))),
			after !== null
				&& !refreshing
				&& h.div.key(`after ${after}`).onMount(appears().pipe(Mount.map(() => set({ cursors: (loaded) => [...loaded, after] })))),
		);
	},
	who: "signedIn",
});
