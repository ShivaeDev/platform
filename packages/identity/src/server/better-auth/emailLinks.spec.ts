import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { sendsEmails, unconfirmed } from "#test/app/emailTraits.ts";
import { app } from "#test/app/story.ts";

app.it(
	"alice counts as unconfirmed until she opens the link in her email, which takes her on to the invitation",
	[sendsEmails(), unconfirmed("alice")],
	function* ({ asksForEmail, opensLink, sees }) {
		yield* asksForEmail("alice", "ConfirmAccount", { returnTo: "/invite?code=team" });

		yield* outcomes([
			["before", () => sees({ cookie: "alice" }), { user: { emailVerified: false } }],
			["the link", () => opensLink("ConfirmAccount"), { body: "", location: "/invite?code=team", status: 302 }],
			["after", () => sees({ cookie: "alice" }), { user: { emailVerified: true } }],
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
