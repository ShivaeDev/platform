import { returnPath } from "@shivaedev/client/returnPath.ts";
import { queryView } from "@shivaedev/client/ui/queryView.ts";
import { lastSignIn } from "@shivaedev/client/ways/lastSignIn.ts";
import { Stack } from "@shivaedev/kit/Stack.ts";
import type { AccountAuth } from "#AccountAuth.ts";
import { pageAddress } from "#adapters/pageAddress.ts";
import { offersOf } from "#ways/offers.ts";
import { providerButton } from "#ways/providerButton.ts";
import { providerRefusal } from "#ways/providerRefusal.ts";

function wantedPage() {
	const { href, search } = pageAddress();
	return returnPath(new URLSearchParams(search).get("returnTo") ?? "/", href);
}

// The buttons of the providers that the server offers, for a page where somebody signs in or signs up. They lead to the page that the person
// wanted, as the password does.
export function signInWays(auth: AccountAuth) {
	const { signInWith } = auth.actions;
	const ProviderButton = signInWith && providerButton(signInWith);
	const offers = offersOf(auth);
	return queryView({
		name: "SignInWays",
		queries: () => ({ offers }),
		view: (h, { offers: { providers } }) => {
			const last = lastSignIn();
			return (
				providers.length > 0
				&& ProviderButton !== undefined
				&& Stack(h).children(
					providerRefusal(h),
					last === "email" && h.p.class("kit-hint").children("Last time you signed in with your password."),
					providers.map(({ id, name }) =>
						ProviderButton(h, {
							key: id,
							props: { label: `Continue with ${name}`, note: last === id ? "Last used" : undefined, provider: id, returnTo: wantedPage() },
						}),
					),
				)
			);
		},
	});
}
