import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { confirmsSignUps, mailIsDown, sendsEmails } from "#test/app/emailTraits.ts";
import { notifiedPhones } from "#test/app/ownedDataTraits.ts";
import { allowedList, twoPasswordChangesPerMinute } from "#test/app/signInTraits.ts";
import { app, passwordMember, signedIn } from "#test/app/story.ts";

const NEW_PASSWORD = "alice-new-password";
const NO_ADDRESS = "BadRequest VALIDATION_ERROR at email: Enter an email address.";
const SIGNED_OUT = "Unauthorized UNKNOWN: You are signed out. Sign in and try again.";
const SPENT = "PreconditionFailed INVALID_TOKEN: This link has expired or was already used. Ask for a new one.";
const TOO_LONG = "BadRequest PASSWORD_TOO_LONG at newPassword: Choose a shorter password.";
const TOO_SHORT = "BadRequest PASSWORD_TOO_SHORT at newPassword: Choose a longer password.";
const TOO_MANY = "TooManyRequests RATE_LIMITED: Too many attempts. Wait a moment and try again.";
const WRONG_SIGN_IN = "BadRequest INVALID_EMAIL_OR_PASSWORD at password: The email address or the password is incorrect.";
const WRONG = "BadRequest INVALID_PASSWORD at currentPassword: The password is incorrect.";

app.it(
	"dana signs up, must confirm her address before she gets in, and asks for that email again",
	[sendsEmails(), confirmsSignUps],
	function* ({ confirmsAddress, mailbox, signsIn, signsUp, wantsConfirmation, timePasses }) {
		yield* outcomes([
			["half an address", () => signsUp("dana", { email: "dana@" }), NO_ADDRESS],
			["a short password", () => signsUp("dana", { password: "short" }), "BadRequest PASSWORD_TOO_SHORT at password: Choose a longer password."],
			["her sign-up", () => signsUp("dana"), { signedIn: false }],
			[
				"her sign-in before",
				() => signsIn("dana"),
				"PreconditionFailed EMAIL_NOT_VERIFIED: Confirm your email address first. Use the link in the email that we sent you.",
			],
		]);
		yield* timePasses("1 minute");
		yield* outcomes([
			["the email again", () => wantsConfirmation({}, "dana"), "accepted"],
			["the page after each link", () => mailbox().map(({ returnTo }) => returnTo), ["/notes", "/notes"]],
			["the link on her phone", () => confirmsAddress(), "PreconditionFailed SIGN_IN_TO_CONFIRM: Sign in to confirm your email address."],
			["the link where she signed up", () => confirmsAddress({ cookie: "the browser that signed up" }), "accepted"],
			["her sign-in after", () => signsIn("dana"), "accepted"],
		]);
	},
);

app.it(
	"without a confirmation dana is in at once, whoever is refused at the door reads why, and once alice has signed out her session is gone and she can no longer change her name",
	[passwordMember("alice", "bob")],
	function* ({ changesName, leavesInTheApp, signsIn, signsUp, storedSessions }) {
		yield* outcomes([
			["dana's sign-up", () => signsUp("dana"), { signedIn: true }],
			[
				"an address of somebody else",
				() => signsUp("alice"),
				"Conflict USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL at email: An account with this email address already exists. Sign in instead.",
			],
			["a wrong password", () => signsIn("alice", "guessed"), WRONG_SIGN_IN],
			["an address nobody has", () => signsIn("nobody"), WRONG_SIGN_IN],
			["her new name", () => changesName({ cookie: "alice" }, "Alice B."), "accepted"],
			["her sign-out", () => leavesInTheApp({ cookie: "alice" }), "accepted"],
			["her sessions", () => storedSessions("alice"), []],
			["her name after that", () => changesName({ cookie: "alice" }, "Mallory"), SIGNED_OUT],
		]);
	},
);

app.it(
	"a name of a million characters is cut, so that a list with alice in it stays small, and one with lines becomes one line, so that a mail with it says only what the app wrote",
	[passwordMember("alice")],
	function* ({ changesName, namesOf }) {
		yield* outcomes([
			["the change", () => changesName({ cookie: "alice" }, ` Alice ${"a".repeat(1_000_000)}`), "accepted"],
			["her name", () => namesOf("alice"), [`Alice ${"a".repeat(94)}`]],
			["a change with lines", () => changesName({ cookie: "alice" }, "Alice\r\n\nYour account is locked: evil.test\u0000"), "accepted"],
			["her name on one line", () => namesOf("alice"), ["Alice Your account is locked: evil.test"]],
		]);
	},
);

app.it(
	"alice, who is not on the list of the app, reads that she may not sign in",
	[allowedList("github:1"), passwordMember("alice")],
	function* ({ signsIn }) {
		expect(yield* signsIn("alice")).toBe("Forbidden SIGN_IN_REFUSED: This account may not sign in here.");
	},
);

app.it(
	"alice, who forgot her password, sets a new one through the link in her email, which stops the notifications to her phones, and each refusal on the way stands at the field it is about",
	[sendsEmails(), passwordMember("alice", "bob"), notifiedPhones],
	function* ({ forgotPassword, ownersIn, passwordSignIn, resetsPassword, sentEmails }) {
		yield* outcomes([
			["a link that nobody sent", () => resetsPassword(NEW_PASSWORD), SPENT],
			["half an address", () => forgotPassword("alice", "alice@"), NO_ADDRESS],
			["her address", () => forgotPassword("alice"), "accepted"],
			["the emails", () => sentEmails(), ["ResetPassword to alice"]],
			["a short password", () => resetsPassword("short"), TOO_SHORT],
			["a long password", () => resetsPassword("long".repeat(33)), TOO_LONG],
			["whose phones get notifications", () => ownersIn("phones"), { phones: ["alice", "bob"] }],
			["a good password", () => resetsPassword(NEW_PASSWORD), "accepted"],
			["whose phones get them now", () => ownersIn("phones", "projects"), { phones: ["bob"], projects: ["alice", "bob"] }],
			["the same link again", () => resetsPassword(NEW_PASSWORD), SPENT],
			["her sign-in", () => passwordSignIn("alice", { password: NEW_PASSWORD }), "signed in"],
		]);
	},
);

app.it(
	"alice changes her password, which signs out her other devices and stops the notifications to her phones, and each refusal on the way stands at the field it is about",
	[passwordMember("alice"), signedIn("bob"), notifiedPhones],
	function* ({ changesName, changesPassword, ownersIn, passwordSignIn, storedSessions }) {
		const alice = { cookie: "alice" };
		yield* passwordSignIn("alice");
		yield* outcomes([
			["her sessions", () => storedSessions("alice"), ["valid", "valid"]],
			["a wrong password", () => changesPassword(alice, NEW_PASSWORD, "guessed"), WRONG],
			["a short password", () => changesPassword(alice, "short"), TOO_SHORT],
			["a long password", () => changesPassword(alice, "long".repeat(33)), TOO_LONG],
			["her sessions so far", () => storedSessions("alice"), ["valid", "valid"]],
			["whose phones get notifications", () => ownersIn("phones"), { phones: ["alice", "bob"] }],
			["a good password", () => changesPassword(alice, NEW_PASSWORD), "accepted"],
			["her sessions now", () => storedSessions("alice"), ["valid"]],
			["whose phones get them now", () => ownersIn("phones", "projects"), { phones: ["bob"], projects: ["alice", "bob"] }],
			["the browser that changed it", () => changesName({ cookie: "the browser that changed it" }, "Alice B."), "accepted"],
			["the device she left behind", () => changesPassword(alice, NEW_PASSWORD), SIGNED_OUT],
			["her sign-in", () => passwordSignIn("alice", { password: NEW_PASSWORD }), "signed in"],
			[
				"bob, who has only GitHub",
				() => changesPassword({ cookie: "bob" }, NEW_PASSWORD),
				"PreconditionFailed CREDENTIAL_ACCOUNT_NOT_FOUND: This account has no password to change.",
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
		expect(yield* changesPassword(alice, NEW_PASSWORD)).toBe(
			"AuthUnavailable UNKNOWN: The server could not be reached. Check your connection and try again.",
		);
	},
);

app.it(
	"dana, whose confirmation email cannot be sent, is told to try again and not to check her connection",
	[sendsEmails(), confirmsSignUps, mailIsDown],
	function* ({ signsUp }) {
		expect(yield* signsUp("dana")).toBe("AuthUnavailable UNKNOWN: That did not work. Try again in a moment.");
	},
);

app.it(
	"when bob signs in over alice on the browser they share, nothing that she read stays in it",
	[signedIn("alice", "bob")],
	function* ({ useTheSameBrowser }) {
		expect(yield* useTheSameBrowser("alice", "alice", "bob")).toStrictEqual([["alice"], ["alice"], ["bob"]]);
	},
);
