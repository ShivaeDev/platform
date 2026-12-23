import { expect, it } from "vitest";
import { sessionCookie } from "#identity/sessionCookie.ts";

it("picks the session cookie of a host with secure cookies out of the others", () => {
	const cookies = [
		{ name: "better-auth.session_data", value: "cache" },
		{ name: "__Secure-better-auth.session_token", value: "token.signature" },
		{ name: "theme", value: "dark" },
	];

	expect(sessionCookie(cookies)).toStrictEqual({ name: "__Secure-better-auth.session_token", value: "token.signature" });
});
