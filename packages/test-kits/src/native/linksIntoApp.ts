import { Effect } from "effect";
import type { Phone } from "#native/adapters/phonePlugins.ts";

export function linksIntoApp(phone: Phone, tell: (url: string) => void) {
	function opensLink(url: string) {
		return Effect.sync(() => {
			if (phone.system === "iOS") {
				phone.link = url;
			}
			tell(url);
		});
	}
	return {
		// The provider's page leads to its link, or the person closes it. An iPhone gives that link to nobody but the app that opened the page.
		leavesSignInPage: (link?: string) =>
			Effect.suspend(() => {
				const left = phone.signInPage;
				phone.signInPage = undefined;
				if (left === undefined) {
					return Effect.die(new Error("No provider's sign-in page is open"));
				}
				left.leaves(link);
				return phone.system === "iOS" || link === undefined ? Effect.void : opensLink(link);
			}),
		opensLink,
		signInPage: () => phone.signInPage?.url,
	};
}
