import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { confirmsSignUps, linksSignIn, sendsEmails, unconfirmed } from "#test/app/emailTraits.ts";
import { googleAnswers } from "#test/app/googleTraits.ts";
import { guestsMayTry } from "#test/app/guestTraits.ts";
import { notesAndProjects } from "#test/app/ownedDataTraits.ts";
import { NEW_PASSWORD } from "#test/app/signInVerbs.ts";
import { app, guestApp, passwordMember } from "#test/app/story.ts";

app.it(
	"alice counts as unconfirmed and the app has no address for her until she opens the link in her email, which takes her on to the invitation",
	[sendsEmails(), unconfirmed("alice")],
	function* ({ addressesOf, asksForEmail, opensLink, sees }) {
		yield* asksForEmail("alice", "ConfirmAccount", { returnTo: "/invite?code=team" });

		yield* outcomes([
			["before", () => sees({ cookie: "alice" }), { user: { emailVerified: false } }],
			["where the app may write to her", () => addressesOf("alice"), ["no address"]],
			["the link", () => opensLink("ConfirmAccount", { cookie: "alice" }), { body: "", location: "/invite?code=team", status: 302 }],
			["after", () => sees({ cookie: "alice" }), { user: { emailVerified: true } }],
			["where it may write now", () => addressesOf("alice"), ["alice@example.test"]],
		]);
	},
);

app.it(
	"a link confirms an address only together with the password of its account: where nobody is signed in it changes nothing, and with the next sign-in it counts",
	[sendsEmails(), linksSignIn, unconfirmed("alice")],
	function* ({ asksForEmail, opensLink, passwordSignIn, sees, sessionHolders }) {
		const waits = { body: expect.stringContaining("sign_in_to_confirm"), location: undefined, status: 401 };
		const before = { user: { emailVerified: false } };
		yield* asksForEmail("alice", "ConfirmAccount", { returnTo: "/" });

		yield* outcomes([
			["the link on her phone", () => opensLink("ConfirmAccount"), waits],
			["a wrong password", () => passwordSignIn("alice", { password: "wrong-password", with: "the link that waits" }), "INVALID_EMAIL_OR_PASSWORD"],
			["the password alone", () => passwordSignIn("alice"), "EMAIL_NOT_VERIFIED"],
			["her address", () => sees({ cookie: "alice" }), before],
			["the password and the link", () => passwordSignIn("alice", { with: "the link that waits" }), "signed in"],
			["her address afterwards", () => sees({ cookie: "alice" }), { user: { emailVerified: true } }],
			["the link once more", () => opensLink("ConfirmAccount"), { body: "", location: "/", status: 302 }],
			["who is signed in", () => sessionHolders(), ["alice"]],
		]);
	},
);

app.it(
	"erin signs up and opens the link in the same browser, which signs her in there without the password",
	[sendsEmails(), confirmsSignUps, linksSignIn],
	function* ({ opensLink, sessionHolders, signUp }) {
		yield* outcomes([
			["her sign-up", () => signUp("erin"), "signed up"],
			["who is signed in", () => sessionHolders(), []],
			["the link", () => opensLink("ConfirmAccount", { cookie: "the browser that signed up" }), { body: "", location: "/", status: 302 }],
			["who is signed in then", () => sessionHolders(), ["erin"]],
		]);
	},
);

app.it(
	"a new password through the mail confirms an address that nobody had confirmed, and no older way into the account is left",
	[googleAnswers, sendsEmails(), unconfirmed("alice")],
	function* ({ forgotPassword, googleSignIn, passwordSignIn, resetsPassword, returnsWithGoogle, sessionHolders, waysToSignIn }) {
		yield* outcomes([
			["her ways before", () => waysToSignIn("alice"), ["password", "GitHub"]],
			["Google before", () => googleSignIn("alice"), "account_not_linked"],
			["asking for the link", () => forgotPassword("alice"), "accepted"],
			["the link", () => resetsPassword(NEW_PASSWORD), "accepted"],
			["who is signed in", () => sessionHolders(), []],
			["the new password", () => passwordSignIn("alice", { password: NEW_PASSWORD }), "signed in"],
		]);

		yield* returnsWithGoogle("alice");

		yield* outcomes([["her ways", () => waysToSignIn("alice"), ["password", "Google alice@example.test"]]]);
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
	"robin tries the app as a guest and then opens the link of a new account of theirs, which asks for its password",
	[guestsMayTry, notesAndProjects, sendsEmails(), linksSignIn, unconfirmed("alice")],
	function* ({ asksForEmail, opensLink, triesTheApp }) {
		yield* triesTheApp("robin");
		yield* asksForEmail("alice", "ConfirmAccount", { returnTo: "/" });

		yield* outcomes([
			[
				"the link",
				() => opensLink("ConfirmAccount", { cookie: "robin" }),
				{ body: expect.stringContaining("sign_in_to_confirm"), location: undefined, status: 401 },
			],
		]);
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
