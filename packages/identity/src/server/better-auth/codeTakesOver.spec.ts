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
	"alice opens the link to her new address on her phone, where a code to the old one lets her in first",
	[mailsCodes()],
	function* ({ asksForCode, changesEmail, opensLink, storedEmails, usesCode }) {
		yield* asksForCode("alice");
		yield* usesCode("alice", { calls: "Alice" });
		yield* changesEmail({ cookie: "alice" }, undefined);
		yield* opensLink("ApproveEmailChange", { cookie: "alice" });
		yield* asksForCode("alice", "her phone");
		yield* outcomes([
			[
				"the link, signed out",
				() => opensLink("ConfirmNewAddress"),
				expect.objectContaining({ body: expect.stringContaining("sign_in_to_confirm") }),
			],
			["the address", () => storedEmails(), ["alice@example.test"]],
			["a code on her phone", () => usesCode("alice", { as: "her phone", from: "her phone" }), "alice's account"],
			["the link again", () => opensLink("ConfirmNewAddress", { cookie: "her phone" }), expect.objectContaining({ status: 302 })],
			["the address", () => storedEmails(), ["new@example.test"]],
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
