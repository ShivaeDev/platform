import { Duration } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import {
	allowedList,
	gitHubAnswers,
	githubEntries,
	nativeHookHandsSessionsTo,
	signUpsStayOut,
	strangersWithSessions,
} from "#test/app/signInTraits.ts";
import { app, passwordMember, signedIn } from "#test/app/story.ts";

const REFUSED = "sign_in_refused";
const AUTH_UNAVAILABLE = "failed with auth unavailable";
const UNAUTHORIZED = "failed with unauthorized";

app.it(
	"with only alice on the list she signs in with GitHub and reads her linked account, and nobody else is even stored as a user",
	[allowedList(" github : 1001 , custom-provider:1002 , custom-provider:opaque:account-id "), gitHubAnswers, signUpsStayOut],
	function* ({ accountReads, gitHubSignIn, signUp, storedUsers }) {
		const accounts = [{ accountId: "1001", providerId: "github" }];
		yield* outcomes([
			["alice's sign-in", () => gitHubSignIn("alice"), "signed in"],
			["alice's accounts", () => accountReads({ cookie: "alice" }), [accounts, accounts, accounts]],
			["bob's sign-in", () => gitHubSignIn("bob"), REFUSED],
			["dana's sign-up by email, which does not tell her whether she may", () => signUp("dana"), "signed up"],
			["users", () => storedUsers(), ["alice"]],
		]);
	},
);

app.it(
	"taking bob off the list ends his sessions at his next request and refuses his next sign-in, and alice stays signed in",
	[allowedList(githubEntries("alice", "bob")), gitHubAnswers, signedIn("alice", "bob")],
	function* ({ accountReads, agentActsFor, allowedAccountsBecome, gitHubSignIn, hostStops, logged, sees, storedSessions }) {
		yield* outcomes([
			["bob's sign-in", () => gitHubSignIn("bob"), "signed in"],
			["bob's sessions", () => storedSessions("bob"), ["valid", "valid"]],
			["an agent of bob's", () => agentActsFor("bob"), true],
		]);

		yield* allowedAccountsBecome(githubEntries("alice"));

		yield* outcomes([
			["alice", () => sees({ cookie: "alice" }), { user: { name: "alice" } }],
			["an agent of bob's", () => agentActsFor("bob"), false],
			["bob", () => sees({ cookie: "bob", requestId: "bob-comes-back" }), UNAUTHORIZED],
			["bob's accounts", () => accountReads({ cookie: "bob" }), UNAUTHORIZED],
			["bob's sessions", () => storedSessions("bob"), []],
			["bob's sign-in", () => gitHubSignIn("bob"), REFUSED],
		]);
		yield* hostStops();
		expect(yield* logged("The sign-in policy revoked a user's sessions")).toStrictEqual([
			{ method: "members.profile", requestId: "bob-comes-back", traced: true, user: "bob" },
		]);
	},
);

app.it(
	"when the app starts it ends the sessions of everyone the list leaves out, however many they are, and a second run ends none",
	[allowedList(githubEntries("alice")), strangersWithSessions(120), signedIn("alice", "bob")],
	function* ({ revokesUnlisted, sessionHolders }) {
		yield* outcomes([
			["the first run", () => revokesUnlisted(), { sessions: 121, users: 121 }],
			["who is still signed in", () => sessionHolders(), ["alice"]],
			["the second run", () => revokesUnlisted(), { sessions: 0, users: 0 }],
		]);
	},
);

app.it(
	"an app without a list ends nobody's session when it starts",
	[signedIn("alice", "bob")],
	function* ({ agentActsFor, revokesUnlisted, sessionHolders }) {
		yield* outcomes([
			["the run", () => revokesUnlisted(), { sessions: 0, users: 0 }],
			["who is still signed in", () => sessionHolders(), ["alice", "bob"]],
			["an agent of bob's", () => agentActsFor("bob"), true],
		]);
	},
);

app.it(
	"while the list cannot be read, everyone is told that sign-in is unavailable, and nobody loses a session or is let in",
	[allowedList(githubEntries("alice")), gitHubAnswers, passwordMember("alice")],
	function* ({ agentActsFor, allowedAccountsBecome, gitHubSignIn, identity, passwordSignIn, revokesUnlisted, sessionHolders, storedUsers }) {
		yield* allowedAccountsBecome("github");

		yield* outcomes([
			["alice", () => identity({ cookie: "alice" }), AUTH_UNAVAILABLE],
			["an agent of alice's", () => agentActsFor("alice"), AUTH_UNAVAILABLE],
			["alice's sign-in", () => passwordSignIn("alice"), "sign_in_unavailable"],
			["bob's first sign-in", () => gitHubSignIn("bob"), "sign_in_unavailable"],
			["the run at the next start", () => revokesUnlisted(), "failed with config error"],
			["who is still signed in", () => sessionHolders(), ["alice"]],
			["users", () => storedUsers(), ["alice"]],
		]);
	},
);

app.it(
	"whoever refuses consent at GitHub, or comes back with a code that has expired, is not signed in",
	[gitHubAnswers],
	function* ({ gitHubConsentEnds, gitHubSignIn, storedUsers }) {
		const late = yield* gitHubSignIn("alice", Duration.minutes(2));
		yield* gitHubConsentEnds();

		yield* outcomes([
			["alice, two minutes late", late, "invalid_code"],
			["bob, without consent", () => gitHubSignIn("bob"), "access_denied"],
			["users", () => storedUsers(), []],
		]);
	},
);

app.it(
	"when alice's session ends while the app answers her, her linked accounts stay closed as they do for a stranger",
	[signedIn("alice")],
	function* ({ accountReads, sessionEndsDuringAccountRead }) {
		yield* sessionEndsDuringAccountRead();

		expect(yield* accountReads({ cookie: "alice" })).toStrictEqual(["Unauthorized", "Unauthorized", "Unauthorized"]);
	},
);

app.it(
	"when the app's own hook hands a session to somebody else, the list decides about the person who receives it",
	[allowedList(githubEntries("alice")), nativeHookHandsSessionsTo("bob"), passwordMember("alice", "bob")],
	function* ({ allowedAccountsBecome, passwordSignIn, storedSessions }) {
		yield* outcomes([
			["alice's sign-in", () => passwordSignIn("alice"), REFUSED],
			["bob's sessions", () => storedSessions("bob"), ["valid"]],
		]);
		yield* allowedAccountsBecome(githubEntries("bob"));
		yield* passwordSignIn("alice");
		yield* outcomes([
			["alice's sessions, with bob on the list", () => storedSessions("alice"), ["valid"]],
			["bob's sessions, with bob on the list", () => storedSessions("bob"), ["valid", "valid"]],
		]);
	},
);
