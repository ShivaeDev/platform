import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { mailsCodes, unconfirmed } from "#test/app/emailTraits.ts";
import { signedInYesterday } from "#test/app/googleTraits.ts";
import { app, passwordMember } from "#test/app/story.ts";

app.it(
	"somebody signed up with alice's address before her: her first code makes the account hers alone",
	[mailsCodes(), unconfirmed("alice")],
	function* ({ asksForCode, clientChangesEmail, copyLinkOf, opensCopyLink, opensLink, sees, storedEmails, timePasses, usesCode, waysToSignIn }) {
		const before = { cookie: "alice" };
		yield* outcomes([["the stranger asks for an address of their own", () => clientChangesEmail("alice"), "accepted"]]);
		yield* timePasses("1 minute");
		const copy = yield* copyLinkOf("alice");
		yield* asksForCode("alice");
		yield* outcomes([["alice", () => usesCode("alice"), "alice's account"]]);
		yield* opensLink("ConfirmNewAddress");
		yield* outcomes([
			["the address", () => storedEmails(), ["alice@example.test"]],
			["ways to sign in", () => waysToSignIn("alice"), []],
			["the stranger's link to a copy of her data", () => opensCopyLink(copy), { answer: "HTTP 404", text: expect.anything() }],
			["what alice sees", () => sees(before), { user: { email: "alice@example.test", emailVerified: true } }],
		]);
	},
);

app.it(
	"an account with a password from before, whoever set it, is alice's alone from her first code on, and the next code ends nothing",
	[mailsCodes(), passwordMember("alice")],
	function* ({ asksForCode, sees, usesCode, waysToSignIn }) {
		yield* asksForCode("alice");
		yield* outcomes([
			["her first code", () => usesCode("alice", { as: "she herself" }), "alice's account"],
			["whoever was there before", () => sees({ cookie: "alice" }), "failed with unauthorized"],
			["ways to sign in", () => waysToSignIn("she herself"), []],
		]);
		yield* asksForCode("alice", "her phone");
		yield* outcomes([
			["her next code", () => usesCode("alice", { from: "her phone" }), "alice's account"],
			["where she was", () => sees({ cookie: "she herself" }), { user: { emailVerified: true } }],
		]);
	},
);

app.it(
	"bob asks to have alice's address, and she presses the link: her first code makes the account hers alone",
	[mailsCodes(), passwordMember("bob")],
	function* ({ asksForCode, changesEmail, opensLink, sees, usesCode, waysToSignIn }) {
		yield* changesEmail({ cookie: "bob" }, undefined);
		yield* opensLink("ApproveEmailChange", { cookie: "bob" });
		yield* opensLink("ConfirmNewAddress");
		yield* asksForCode("new");
		yield* outcomes([
			["her code", () => usesCode("new"), "bob's account"],
			["bob", () => sees({ cookie: "bob" }), "failed with unauthorized"],
			["what he could sign in with", () => waysToSignIn("new"), []],
		]);
	},
);

app.it(
	"an old password opens nothing where people sign in with codes: what it guarded takes a sign-in of the last day",
	[mailsCodes(), passwordMember("alice"), signedInYesterday("alice")],
	function* ({ accountPageOf, asksForCode, changesEmail, deletesAccountNaming, usesCode }) {
		const address = "alice@example.test";
		yield* outcomes([
			["her page", () => accountPageOf("alice"), expect.objectContaining({ hasPassword: false })],
			["a new address", () => changesEmail({ cookie: "alice" }, undefined), "SESSION_NOT_FRESH"],
			["deleting", () => deletesAccountNaming("alice", address), expect.stringContaining("Sign in again")],
		]);
		yield* asksForCode("alice");
		yield* usesCode("alice");
		yield* outcomes([
			["a new address after a code", () => changesEmail({ cookie: "alice" }, undefined), "accepted"],
			["deleting after a code", () => deletesAccountNaming("alice", address), "deleted"],
		]);
	},
);
