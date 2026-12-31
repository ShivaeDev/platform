import { AccountSection } from "@shivaedev/account/AccountSection.ts";
import { DataSection } from "@shivaedev/account/DataSection.ts";
import { page } from "@shivaedev/client/ui/page.ts";

const WARNING = "Your account and everything you saved are removed for good. This cannot be undone.";

export const AccountPage = page("/account", {
	title: "Your account",
	view: (h, { title }) =>
		h.main
			.class("mx-auto w-full max-w-2xl space-y-8 px-4 py-6 sm:px-6 sm:py-12")
			.children(h.h1.class("text-3xl font-semibold").children(title), AccountSection(h, {}), DataSection(h, { props: { warning: WARNING } })),
	who: "signedIn",
});
