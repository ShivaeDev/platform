import { Schema } from "effect";
import { part } from "@shivaedev/client/ui/part.ts";
import { entryCard } from "#client/ui/admin/entryCard.ts";
import { Inbox } from "#generated/Inbox.ts";

// What people wrote about an error, for `beside` of the admin area's list of errors.
export const AboutError = part("FeedbackAboutError", {
	contract: Inbox,
	props: { errorId: Schema.String },
	queries: ({ api }) => ({ entries: api.aboutErrors.query() }),
	view: (h, { api, entries, errorId }) => {
		const about = entries.filter((entry) => entry.errorId === errorId);
		return (
			about.length > 0
			&& h.ul
				.class("grid min-w-0 gap-3")
				.attr("aria-label", "What people wrote about it")
				.children(about.map((entry) => entryCard(h, api, entry)))
		);
	},
});
