import type { State } from "#test/app/state.ts";

// What a browser keeps of a sign-up, so that a story can go on in the same one.
export function keepsSignUp({ accounts }: State, name: string, headers: Headers) {
	const cookie = headers
		.getSetCookie()
		.map((line) => line.replace(/;.*$/u, ""))
		.join("; ");
	accounts.set("the browser that signed up", { cookie, credential: "", session: "", user: { id: "nobody yet", name } });
}
