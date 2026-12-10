import { expect, it } from "vitest";
import { sessionCookie } from "#identity/sessionCookie.ts";

for (const name of ["better-auth.session_token", "__Secure-better-auth.session_token"]) {
	it(`picks ${name} out of the other cookies`, () => {
		const cookies = [
			{ name: "better-auth.session_data", value: "cache" },
			{ name, value: "token.signature" },
			{ name: "theme", value: "dark" },
		];

		expect(sessionCookie(cookies)).toStrictEqual({ name, value: "token.signature" });
	});
}

it("finds no session cookie among cookies with similar names", () => {
	expect(sessionCookie([{ name: "other.session_token" }, { name: "better-auth.session_token_old" }])).toBeUndefined();
});
