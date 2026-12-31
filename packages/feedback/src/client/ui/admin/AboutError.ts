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

interface Placed {
	readonly props: { readonly errorId: string };
}

// What people wrote about an error, for `beside` of the admin area's list of errors.
export const AboutError = contractView("AboutErrorPart", Inbox, (h, inbox, { props }: Placed) => About(h, { props: { ...props, inbox } }));
