import { identity, Option } from "effect";
import { part } from "@shivaedev/client/ui/part.ts";
import { Button } from "@shivaedev/kit/Button.ts";
import { EmptyState } from "@shivaedev/kit/EmptyState.ts";
import { Row } from "@shivaedev/kit/Row.ts";
import { entryCard } from "#client/ui/admin/entryCard.ts";
import { Inbox } from "#generated/Inbox.ts";

// What people sent, to be drawn on a page of the admin area.
export const FeedbackInbox = part("FeedbackInbox", {
	contract: Inbox,
	queries: ({ api, turned }) => ({ page: api.entries.query(turned.slice(-1).reduce((_, cursor) => ({ cursor }), {})) }),
	state: { turned: identity<readonly string[]>([]) },
	view: (h, { api, page: { entries, next }, set, turned }) =>
		h.section.attr("aria-label", "Feedback").children(
			entries.length === 0
				? EmptyState(h, "No open feedback.", { description: "What people send you is here until you mark it as done." })
				: h.ul
						.class("grid min-w-0 gap-4")
						.attr("aria-label", "Feedback received")
						.children(entries.map((entry) => entryCard(h, api, entry))),
			(turned.length > 0 || Option.isSome(next))
				&& Row(h).children(
					Button(h, "Newer", { disabled: turned.length === 0, variant: "outline" }).on("click", set({ turned: (pages) => pages.slice(0, -1) })),
					Button(h, "Older", { disabled: Option.isNone(next), variant: "outline" }).on(
						"click",
						set({ turned: (pages) => [...pages, ...Option.toArray(next)] }),
					),
				),
		),
});
