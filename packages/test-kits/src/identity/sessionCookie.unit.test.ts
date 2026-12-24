import { expect, it } from "vitest";
import { sessionCookie, sessionLogin } from "#identity/sessionCookie.ts";

it("picks the session cookie of a host with secure cookies out of the others", () => {
	const cookies = [
		{ name: "better-auth.session_data", value: "cache" },
		{ name: "__Secure-better-auth.session_token", value: "token.signature" },
		{ name: "theme", value: "dark" },
	];

	expect(sessionCookie(cookies)).toStrictEqual({ name: "__Secure-better-auth.session_token", value: "token.signature" });
});

it("reads the login out of the cookie as the app saves it", () => {
	expect(sessionLogin([{ name: "better-auth.session_token", value: "token.sig%2Fnature%3D" }])).toBe("token.sig/nature=");
});
