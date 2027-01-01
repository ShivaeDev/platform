// Somebody whose link needs the password comes from the page behind it, and the sign-in page goes back there afterwards. The token goes along
// with the password, because an app may refuse a sign-in until the address is confirmed.
export function waitingConfirmation(): { readonly confirmationToken?: string } {
	const search = "location" in globalThis ? globalThis.location.search : "";
	const [, wanted] = (new URLSearchParams(search).get("returnTo") ?? "").split("?", 2);
	const token = new URLSearchParams(wanted).get("token");
	return token === null ? {} : { confirmationToken: token };
}
