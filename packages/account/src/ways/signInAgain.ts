import type { Html } from "effect/ui/html";
import type { SignInOffers } from "@shivaedev/identity/signInOffers.ts";
import { Stack } from "@shivaedev/kit/Stack.ts";
import type { Profile } from "#account.ts";
import { pageAddress } from "#pageAddress.ts";
import { ProviderButton } from "#ways/ProviderButton.ts";

interface Asked {
	readonly hash: string;
	readonly offers: SignInOffers;
	readonly profile: Profile;
}

// Somebody without a password shows with a new sign-in that it is still them, and comes back to the dialog that they left.
export function signInAgain<M>(h: Html.H<M>, { hash, offers, profile }: Asked) {
	const theirs = offers.providers.filter(({ id }) => profile.signIns.some(({ provider }) => provider === id));
	if (theirs.length === 0) {
		return h.p.children("First show that it is you: sign out, sign in again and come back here.");
	}
	const returnTo = new URL(`#${hash}`, pageAddress().href).href;
	return Stack(h).children(
		h.p.children("First show that it is you."),
		theirs.map(({ id, name }) => ProviderButton(h, { key: id, props: { label: `Sign in with ${name} again`, provider: id, returnTo } })),
	);
}
