import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { sendsEmails } from "#test/app/emailTraits.ts";
import { twoPasswordChangesPerMinute } from "#test/app/signInTraits.ts";
import { app, passwordMember, signedIn } from "#test/app/story.ts";

const NEW_PASSWORD = "alice-new-password";
const SPENT = "PreconditionFailed: This link has expired or was already used. Ask for a new one.";
const TOO_LONG = "BadRequest at newPassword: Choose a shorter password.";
const TOO_SHORT = "BadRequest at newPassword: Choose a longer password.";
const TOO_MANY = "TooManyRequests: Too many attempts. Wait a moment and try again.";
const WRONG = "BadRequest at currentPassword: The password is incorrect.";

app.it(
	"alice, who forgot her password, sets a new one through the link in her email, and each refusal on the way stands at the field it is about",
	[sendsEmails(), passwordMember("alice")],
	function* ({ forgotPassword, passwordSignIn, resetsPassword, sentEmails }) {
		yield* outcomes([
			["a link that nobody sent", () => resetsPassword(NEW_PASSWORD), SPENT],
			["half an address", () => forgotPassword("alice", "alice@"), "BadRequest at email: Enter an email address."],
			["her address", () => forgotPassword("alice"), "accepted"],
			["the emails", () => sentEmails(), ["ResetPassword to alice"]],
			["a short password", () => resetsPassword("short"), TOO_SHORT],
			["a long password", () => resetsPassword("long".repeat(33)), TOO_LONG],
			["a good password", () => resetsPassword(NEW_PASSWORD), "accepted"],
			["the same link again", () => resetsPassword(NEW_PASSWORD), SPENT],
			["her sign-in", () => passwordSignIn("alice", { password: NEW_PASSWORD }), "signed in"],
		]);
	},
);

app.it(
	"alice changes her password, which signs out her other devices, and each refusal on the way stands at the field it is about",
	[passwordMember("alice"), signedIn("bob")],
	function* ({ changesPassword, passwordSignIn, storedSessions }) {
		const alice = { cookie: "alice" };
		yield* passwordSignIn("alice");
		yield* outcomes([
			["her sessions", () => storedSessions("alice"), ["valid", "valid"]],
			["a wrong password", () => changesPassword(alice, NEW_PASSWORD, "guessed"), WRONG],
			["a short password", () => changesPassword(alice, "short"), TOO_SHORT],
			["a long password", () => changesPassword(alice, "long".repeat(33)), TOO_LONG],
			["her sessions so far", () => storedSessions("alice"), ["valid", "valid"]],
			["a good password", () => changesPassword(alice, NEW_PASSWORD), "accepted"],
			["her sessions now", () => storedSessions("alice"), ["valid"]],
			["the device she left behind", () => changesPassword(alice, NEW_PASSWORD), "Unauthorized: You are signed out. Sign in and try again."],
			["her sign-in", () => passwordSignIn("alice", { password: NEW_PASSWORD }), "signed in"],
			[
				"bob, who has only GitHub",
				() => changesPassword({ cookie: "bob" }, NEW_PASSWORD),
				"PreconditionFailed: This account has no password to change.",
			],
		]);
	},
);

app.it(
	"whoever guesses alice's password too often is told to wait, and a server that does not answer is never read as a wrong password",
	[twoPasswordChangesPerMinute, passwordMember("alice")],
	function* ({ changesPassword, hostStops }) {
		const alice = { cookie: "alice" };
		yield* outcomes([
			["the first guess", () => changesPassword(alice, NEW_PASSWORD, "guess one"), WRONG],
			["the second guess", () => changesPassword(alice, NEW_PASSWORD, "guess two"), WRONG],
			["one too many", () => changesPassword(alice, NEW_PASSWORD), TOO_MANY],
		]);
		yield* hostStops();
		expect(yield* changesPassword(alice, NEW_PASSWORD)).toBe("AuthUnavailable: The account could not be reached.");
	},
);
