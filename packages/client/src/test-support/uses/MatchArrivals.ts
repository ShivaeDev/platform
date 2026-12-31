// Both, on every page: src/modules/items/client/MatchArrivals.tsx. When the partner's answer makes a match, a notice says so and leads there.
// What was there when the app opened is no news, and a match that is taken back takes its notice along.
import { Schema } from "effect";
import { part } from "@shivaedev/client/ui/part.ts";
import { tell } from "@shivaedev/client/ui/tell.ts";
import { api } from "#test/uses/api/api.ts";

export const MatchArrivals = part("MatchArrivals", {
	props: { listId: Schema.String },
	queries: ({ listId }) => ({ matches: api.items.newMatches.query({ listId }) }),
	starts: ({ matches }, before) =>
		before !== undefined && [
			...matches
				.filter(({ id }) => !before.matches.some((each) => each.id === id))
				.map(({ id, title }) => tell(id, { action: { href: "/swipe", label: "Show" }, message: `You both said yes to “${title}”.` })),
			...before.matches.filter(({ id }) => !matches.some((each) => each.id === id)).map(({ id }) => tell(id, null)),
		],
	view: () => null,
});
