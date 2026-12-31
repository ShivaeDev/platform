import { ReadErrors } from "@shivaedev/admin/permissions.ts";
import { onDemand } from "@shivaedev/client/ui/onDemand.ts";
import { page } from "@shivaedev/client/ui/page.ts";
import { InboxPage } from "#admin/InboxPage.ts";
import { aboutError } from "#client/ui/admin/aboutError.ts";

const { path, title } = InboxPage;

// What people sent, for `withAdmin`: a page in the menu of the admin area, and beside each error what people wrote about it.
export const feedbackPages = {
	AdminFeedbackPage: {
		...onDemand({
			load: () => import("#client/ui/admin/InboxScreen.ts"),
			page: ({ InboxScreen }) => page(path, { title, view: (h) => InboxScreen(h), who: ReadErrors }),
			path,
			title,
			who: ReadErrors,
		}),
		besideError: aboutError,
	},
};
