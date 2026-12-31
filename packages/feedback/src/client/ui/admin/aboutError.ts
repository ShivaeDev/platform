import { contractView } from "@shivaedev/client/ui/contractView.ts";
import { queryView } from "@shivaedev/client/ui/queryView.ts";
import { entryCard, type InboxClient } from "#client/ui/admin/entryCard.ts";
import { Inbox } from "#generated/Inbox.ts";

const About = queryView({
	name: "FeedbackAboutError",
	queries: ({ inbox }: { readonly errorId: string; readonly inbox: InboxClient }) => ({ entries: inbox.aboutErrors.query() }),
	view: (h, { entries, errorId, inbox }) => {
		const about = entries.filter((entry) => entry.errorId === errorId);
		return (
			about.length > 0
			&& h.ul
				.class("grid min-w-0 gap-3")
				.attr("aria-label", "What people wrote about it")
				.children(about.map((entry) => entryCard(h, inbox, entry)))
		);
	},
});

// What people wrote about an error, which the page of the inbox brings to the admin area.
export const aboutError = contractView("AboutError", Inbox, (h, inbox, errorId: string) => About(h, { props: { errorId, inbox } }));
