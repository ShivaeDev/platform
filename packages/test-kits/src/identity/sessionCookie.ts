const SESSION_COOKIE = "better-auth.session_token";

// Better Auth prefixes its cookies with __Secure- when the host sets secure cookies, so one name covers both forms.
export function sessionCookie<TCookie extends { readonly name: string }>(cookies: Iterable<TCookie>): TCookie | undefined {
	for (const cookie of cookies) {
		if (cookie.name === SESSION_COOKIE || cookie.name === `__Secure-${SESSION_COOKIE}`) {
			return cookie;
		}
	}
	return undefined;
}

// The login that a phone's app saves for a session. The cookie holds it URL-encoded.
export function sessionLogin(cookies: Iterable<{ readonly name: string; readonly value: string }>) {
	return decodeURIComponent(sessionCookie(cookies)?.value ?? "");
}
