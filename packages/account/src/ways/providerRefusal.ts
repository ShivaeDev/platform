import type { Html } from "effect/ui/html";
import { pageAddress } from "#adapters/pageAddress.ts";

const OTHER = "That did not work. Try again.";
const WORDS = new Map([
	["account_already_linked_to_different_user", "That one already belongs to another account here."],
	[
		"account_not_linked",
		"Your address has an account here that was never confirmed. Sign in with your password and confirm the address, then this works too.",
	],
	["sign_in_refused", "This account has no access here."],
]);

// A provider sends a person whom the server refused back with the reason in the address. Whoever turned back at the provider knows why.
export function providerRefusal<M>(h: Html.H<M>) {
	const error = new URLSearchParams(pageAddress().search).get("error");
	return (
		error !== null
		&& error !== "access_denied"
		&& h.p
			.class("kit-error")
			.attr("role", "alert")
			.children(WORDS.get(error) ?? OTHER)
	);
}
