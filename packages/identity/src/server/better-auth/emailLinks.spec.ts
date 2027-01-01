import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { linksSignIn, sendsEmails, unconfirmed } from "#test/app/emailTraits.ts";
import { guestsMayTry } from "#test/app/guestTraits.ts";
import { notesAndProjects } from "#test/app/ownedDataTraits.ts";
import { app, guestApp, passwordMember } from "#test/app/story.ts";

app.it(
	"alice counts as unconfirmed and the app has no address for her until she opens the link in her email, which takes her on to the invitation",
	[sendsEmails(), unconfirmed("alice")],
	function* ({ addressesOf, asksForEmail, opensLink, sees }) {
		yield* asksForEmail("alice", "ConfirmAccount", { returnTo: "/invite?code=team" });

		yield* outcomes([
			["before", () => sees({ cookie: "alice" }), { user: { emailVerified: false } }],
			["where the app may write to her", () => addressesOf("alice"), ["no address"]],
			["the link", () => opensLink("ConfirmAccount"), { body: "", location: "/invite?code=team", status: 302 }],
			["after", () => sees({ cookie: "alice" }), { user: { emailVerified: true } }],
			["where it may write now", () => addressesOf("alice"), ["alice@example.test"]],
		]);
	},
);

app.it(
	"dana sends bob the link that confirms her own account: bob stays in his, in a browser and on the phone, and the link still works for her",
	[sendsEmails(), linksSignIn, unconfirmed("dana"), passwordMember("bob")],
	function* ({ asksForEmail, opensLink, sees }) {
		const refused = { body: expect.stringContaining("INVALID_USER"), location: undefined, status: 401 };
		yield* asksForEmail("dana", "ConfirmAccount", { returnTo: "/" });

		yield* outcomes([
			["bob opens it", () => opensLink("ConfirmAccount", { cookie: "bob" }), refused],
			["bob, on his phone", () => opensLink("ConfirmAccount", { bearer: "bob" }), refused],
			["her address", () => sees({ cookie: "dana" }), { user: { emailVerified: false } }],
			["dana opens it", () => opensLink("ConfirmAccount", { cookie: "dana" }), { body: "", location: "/", status: 302 }],
		]);
	},
);

guestApp.it(
	"robin tries the app as a guest and signs up as alice, whose link opens in the same browser",
	[guestsMayTry, notesAndProjects, sendsEmails(), linksSignIn, unconfirmed("alice")],
	function* ({ asksForEmail, opensLink, triesTheApp }) {
		yield* triesTheApp("robin");
		yield* asksForEmail("alice", "ConfirmAccount", { returnTo: "/" });

		yield* outcomes([["the link", () => opensLink("ConfirmAccount", { cookie: "robin" }), { body: "", location: "/", status: 302 }]]);
	},
);

app.it(
	"alice's reset link takes her to the page for a new password together with its token",
	[sendsEmails(), unconfirmed("alice")],
	function* ({ asksForEmail, opensLink }) {
		yield* asksForEmail("alice", "ResetPassword", { returnTo: "https://app.example.test/new-password?from=email" });

		yield* outcomes([
			[
				"the link",
				() => opensLink("ResetPassword"),
				{ body: "", location: "https://app.example.test/new-password?from=email&token=<the token>", status: 302 },
			],
		]);
	},
);

app.it(
	"who asks for a new password for an address that nobody has gets the same answer as for alice's, and only alice gets an email",
	[sendsEmails(), unconfirmed("alice")],
	function* ({ answerToResetOf, sentEmails }) {
		const known = yield* answerToResetOf("alice");
		expect(known).toMatchObject({ status: 200 });

		yield* outcomes([
			["the address that nobody has", () => answerToResetOf("nobody"), known],
			["the emails", () => sentEmails(), ["ResetPassword to alice"]],
		]);
	},
);
