import { expect, it } from "vitest";
import { type Audience, decide, type Visitor } from "#ui/decide.ts";

const alice = {
	session: { expiresAt: new Date("2030-01-01"), id: "session" },
	user: { email: "alice@notes.test", emailVerified: true, id: "alice", name: "Alice", permissions: [] },
};
const signedIn = { _tag: "SignedIn", checking: false, session: alice } as const;
const visitor = { _tag: "SignedOut", leaving: false } as const;
const left = { _tag: "SignedOut", leaving: true } as const;

it.each<[string, Audience, Visitor, string, unknown]>([
	[
		"a visitor signs in first and comes back to the page",
		"signedIn",
		visitor,
		"/notes/1?from=mail",
		{ _tag: "Go", href: "/sign-in?returnTo=%2Fnotes%2F1%3Ffrom%3Dmail" },
	],
	["an invited visitor signs up first", "invited", visitor, "/join", { _tag: "Go", href: "/sign-up?returnTo=%2Fjoin" }],
	["somebody who has just signed out goes to the start", "signedIn", left, "/notes/1", { _tag: "Go", href: "/" }],
	["and from the start to sign in, with no way back into the page", "signedIn", left, "/", { _tag: "Go", href: "/sign-in" }],
	["somebody signed in goes on to where they were headed", "signedOut", signedIn, "/sign-in?returnTo=%2Fnotes%2F1", { _tag: "Go", href: "/notes/1" }],
	["but never to another site", "signedOut", signedIn, "/sign-in?returnTo=https%3A%2F%2Felsewhere.test", { _tag: "Go", href: "/" }],
	["and not before the check has said that the session goes on", "signedOut", { ...signedIn, checking: true }, "/sign-in", { _tag: "Wait" }],
	["an address without a page sends her on", ({ user }) => `/people/${user.id}`, signedIn, "/me", { _tag: "Go", href: "/people/alice" }],
	["or is none when it leads nowhere for her", () => undefined, signedIn, "/me", { _tag: "Missing" }],
	["a page for somebody waits until the app knows who is there", "signedIn", { _tag: "Unknown", failed: false }, "/", { _tag: "Wait" }],
	["the page to sign in stands there meanwhile", "signedOut", { _tag: "Unknown", failed: false }, "/sign-in", { _tag: "Show" }],
	["but not while the host is out of reach", "signedOut", { _tag: "Unknown", failed: true }, "/sign-in", { _tag: "Wait" }],
	["a page for anybody does not wait", "anybody", { _tag: "Unknown", failed: false }, "/help", { _tag: "Show" }],
])("%s", (_, audience, who, url, decision) => {
	expect(decide(audience, who, url, true)).toStrictEqual(decision);
});

it("somebody who signs out of an app whose start leads to a list goes to the list, and from there to sign in", () => {
	expect(decide("signedIn", left, "/notes/1", false, "/notes")).toStrictEqual({ _tag: "Go", href: "/notes" });
	expect(decide("signedIn", left, "/notes", false, "/notes")).toStrictEqual({ _tag: "Go", href: "/sign-in" });
});

it("an app without a page to sign up sends an invited visitor to sign in", () => {
	expect(decide("invited", visitor, "/join", false)).toStrictEqual({ _tag: "Go", href: "/sign-in?returnTo=%2Fjoin" });
});
