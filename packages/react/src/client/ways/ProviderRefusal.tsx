import { type AnyRouter, useRouter } from "@tanstack/react-router";

const WORDS = new Map<string, string | undefined>([
	["access_denied", undefined],
	["account_already_linked_to_different_user", "That one already belongs to another account here."],
	[
		"account_not_linked",
		"Your address has an account here that was never confirmed. Sign in with your password and confirm the address, then this works too.",
	],
	["sign_in_refused", "This account has no access here."],
]);

// A provider sends a person whom the server refused back with the reason in the address. Whoever turned back at the provider knows why.
export function ProviderRefusal() {
	const error = new URLSearchParams(useRouter<AnyRouter>().state.location.searchStr).get("error");
	const words = error === null || WORDS.has(error) ? WORDS.get(error ?? "") : "That did not work. Try again.";
	if (words === undefined) {
		return null;
	}
	return (
		<p className="text-destructive text-sm" role="alert">
			{words}
		</p>
	);
}
