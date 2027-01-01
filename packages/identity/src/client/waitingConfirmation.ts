const PAGE = "/confirm-email?";

// Somebody whose link needs the password comes from the page behind it, and the sign-in page goes back there afterwards. The token goes along
// with the password, because an app may refuse a sign-in until the address is confirmed.
export function waitingConfirmation(): { readonly confirmationToken?: string } {
	const search = "location" in globalThis ? globalThis.location.search : "";
	const wanted = new URLSearchParams(search).get("returnTo") ?? "";
	const token = wanted.startsWith(PAGE) ? new URLSearchParams(wanted.slice(PAGE.length)).get("token") : null;
	return token === null ? {} : { confirmationToken: token };
}
