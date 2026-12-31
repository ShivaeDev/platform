import { LAST_SIGN_IN_COOKIE } from "@shivaedev/identity/signInOffers.ts";

// The way that worked last in this browser: the id of a provider, or "email" for the password.
export function lastSignIn(): string | undefined {
	const prefix = `${LAST_SIGN_IN_COOKIE}=`;
	return document.cookie
		.split("; ")
		.find((cookie) => cookie.startsWith(prefix))
		?.slice(prefix.length);
}
