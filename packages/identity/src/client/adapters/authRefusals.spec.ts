import { Effect } from "effect";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { confirmsSignUps, mailIsDown, sendsEmails } from "#test/app/emailTraits.ts";
import { allowedList, githubEntries, nativeHookRefuses, onlyMembersSignIn, roleSeedFailsFor } from "#test/app/signInTraits.ts";
import { app, passwordMember } from "#test/app/story.ts";

const members = ["alice", "carol", "dana", "erin"];

app.it(
	"the app's client tells each refusal apart by its code, whoever refuses, and nobody who is refused gets a session",
	[
		allowedList(githubEntries("bob", "carol", "dana", "erin")),
		onlyMembersSignIn(members),
		nativeHookRefuses("erin"),
		roleSeedFailsFor("carol", "erin"),
		passwordMember("alice", "bob", "carol", "dana", "erin"),
	],
	function* ({ allowedAccountsBecome, clientSignIn, logged, storedSessions }) {
		yield* outcomes([
			["alice, off the list", () => clientSignIn("alice"), { code: "SIGN_IN_REFUSED", known: true, wire: "sign_in_refused" }],
			["bob, no member", () => clientSignIn("bob"), { code: "UNKNOWN", known: true, wire: "MEMBERS_ONLY" }],
			["carol, whose role cannot be stored", () => clientSignIn("carol"), { code: "AUTH_UNAVAILABLE", wire: "role_seed_failed" }],
			["erin, refused by the native hook", () => clientSignIn("erin"), { code: "FAILED_TO_CREATE_SESSION" }],
			["dana's wrong password", () => clientSignIn("dana", "wrong"), { code: "INVALID_EMAIL_OR_PASSWORD", known: true }],
			["dana", () => clientSignIn("dana"), "accepted"],
		]);
		yield* allowedAccountsBecome("github");
		yield* outcomes([
			["dana, while the list cannot be read", () => clientSignIn("dana"), { code: "AUTH_UNAVAILABLE", wire: "sign_in_unavailable" }],
			[
				"whom the app's Effect was asked about",
				() => Effect.map(logged("The app's hook asks for membership"), (lines) => lines.map(({ user }) => user)),
				["alice", "bob", "carol", "dana", "dana"],
			],
			["alice's sessions", () => storedSessions("alice"), ["valid"]],
			["bob's sessions", () => storedSessions("bob"), ["valid"]],
			["carol's sessions", () => storedSessions("carol"), ["valid"]],
			["dana's sessions", () => storedSessions("dana"), ["valid", "valid"]],
			["erin's sessions", () => storedSessions("erin"), ["valid"]],
		]);
	},
);

app.it(
	"when the confirmation email cannot be sent, the new user reads why, and the account is there for the next attempt",
	[sendsEmails(), confirmsSignUps, mailIsDown],
	function* ({ clientSignUp, storedUsers }) {
		yield* outcomes([
			["dana's sign-up", () => clientSignUp("dana"), { code: "UNKNOWN", wire: "MAIL_UNAVAILABLE" }],
			["users", () => storedUsers(), ["dana"]],
		]);
	},
);

app.it(
	"an update of the app waits until alice's sign-in is answered, refused or given up",
	[onlyMembersSignIn(members), passwordMember("alice", "bob")],
	function* ({ appUpdateDuring, callerLeaves, clientSignIn }) {
		const waited = ["may go on", "waits", "may go on"];
		yield* outcomes([
			["alice signs in", () => appUpdateDuring(clientSignIn("alice")), waited],
			["bob, no member", () => appUpdateDuring(clientSignIn("bob")), waited],
			["alice, who gives up", () => appUpdateDuring(callerLeaves("the app's sign-in hook", clientSignIn("alice"))), waited],
		]);
	},
);
