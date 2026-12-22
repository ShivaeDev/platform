import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import {
	allowedList,
	gitHubAnswers,
	githubEntries,
	onlyMembersSignIn,
	passwordResets,
	roleSeedFailsFor,
	usersAreRenamed,
} from "#test/app/signInTraits.ts";
import { NEW_PASSWORD } from "#test/app/signInVerbs.ts";
import { app, passwordMember } from "#test/app/story.ts";

const people = passwordMember("alice", "bob");

app.it(
	"the app's own Effect decides each sign-in with the services, the log annotations and the trace of its request, and a call outside any request gets the services of the start",
	[onlyMembersSignIn(["alice"]), people],
	function* ({ directSignIn, hostStops, logged, passwordSignIn }) {
		yield* outcomes([
			["alice", () => passwordSignIn("alice"), "signed in"],
			["bob", () => passwordSignIn("bob"), "MEMBERS_ONLY"],
			["bob, in a request that names him", () => passwordSignIn("bob", { members: ["bob"] }), "signed in"],
			["bob, outside any request", () => directSignIn("bob"), "MEMBERS_ONLY"],
		]);
		yield* hostStops();
		expect(yield* logged("The app's hook asks for membership")).toMatchObject([
			{ requestId: "alice-signs-in", traced: true, user: "alice" },
			{ requestId: "bob-signs-in", traced: true, user: "bob" },
			{ requestId: "bob-signs-in", traced: true, user: "bob" },
			{ requestId: undefined, traced: false, user: "bob" },
		]);
	},
);

app.it(
	"when the app cannot store a role or read its list, the member is turned away and the operator finds why in the log and the trace of that request",
	[allowedList(githubEntries("alice", "bob")), roleSeedFailsFor("bob"), people],
	function* ({ allowedAccountsBecome, hostStops, logged, loggedReasons, passwordSignIn }) {
		expect(yield* passwordSignIn("bob")).toBe("role_seed_failed");
		yield* allowedAccountsBecome("github:password=opensesame");
		expect(yield* passwordSignIn("alice")).toBe("sign_in_unavailable");

		yield* hostStops();
		yield* outcomes([
			["the role", () => logged("Account role seed failed"), [{ requestId: "bob-signs-in", traced: true }]],
			["the list", () => logged("Sign-in policy check failed"), [{ requestId: "alice-signs-in", traced: true }]],
			[
				"why",
				() => loggedReasons(),
				["Role storage is unavailable: password=<redacted>", expect.stringMatching(/github:password=<redacted>.*AUTH_ALLOWED_ACCOUNTS/u)],
			],
		]);
	},
);

app.it(
	"a new user passes the native hook first and the app's Effect after it, and the Effect that watches sees the user as stored",
	[usersAreRenamed],
	function* ({ logged, signUp, storedUsers }) {
		yield* outcomes([
			["dana", () => signUp("dana"), "signed up"],
			["erin, whom the Effect leaves as she is", () => signUp("erin"), "signed up"],
			["users", () => storedUsers(), ["native dana welcomed", "native erin"]],
			["seen", () => logged("The app saw a new user"), [{ user: "native dana welcomed" }, { user: "native erin" }]],
		]);
	},
);

app.it(
	"an Effect that fails after alice's session is stored tells her so, and one that breaks on bob is a server error that the trace of his request names",
	[onlyMembersSignIn(["alice", "bob"], { broken: "bob", unannounced: "alice" }), people],
	function* ({ failedRequests, hostStops, passwordSignIn, storedSessions }) {
		yield* outcomes([
			["alice", () => passwordSignIn("alice"), "NOTICE_FAILED"],
			["alice's sessions", () => storedSessions("alice"), ["valid", "valid"]],
			["bob", () => passwordSignIn("bob"), "HTTP 500"],
			["bob's sessions", () => storedSessions("bob"), ["valid"]],
		]);
		yield* hostStops();
		expect(yield* failedRequests()).toStrictEqual(["The app's sign-in hook broke"]);
	},
);

app.it(
	"when the app refuses bob after he has set a new password, the password is changed all the same and his old sessions stay ended",
	[passwordResets, people],
	function* ({ passwordSignIn, requestReset, resetPassword, resetSteps, storedSessions }) {
		yield* requestReset("bob");

		yield* outcomes([
			["the reset", () => resetPassword("bob", ["alice"]), "MEMBERS_ONLY"],
			["what the app ran", () => resetSteps(), ["native bob", "effect bob"]],
			["bob's sessions", () => storedSessions("bob"), []],
			["bob's old password", () => passwordSignIn("bob"), "INVALID_EMAIL_OR_PASSWORD"],
			["bob's new password", () => passwordSignIn("bob", { password: NEW_PASSWORD }), "signed in"],
			["alice's sessions", () => storedSessions("alice"), ["valid"]],
		]);
	},
);

app.it(
	"whoever leaves while the app still decides cancels that decision, wherever it waits",
	[allowedList(githubEntries("alice", "bob", "carol")), onlyMembersSignIn(["alice", "bob"]), passwordResets, gitHubAnswers, people],
	function* ({ callerLeaves, gitHubSignIn, identity, passwordSignIn, requestReset, resetPassword }) {
		yield* requestReset("bob");

		yield* outcomes([
			["the app's Effect at sign-in", () => callerLeaves("the app's sign-in hook", passwordSignIn("alice")), "interrupted"],
			["the list at sign-in", () => callerLeaves("the allowed list", passwordSignIn("alice")), "interrupted"],
			["the list at a first sign-in", () => callerLeaves("the allowed list", gitHubSignIn("carol")), "interrupted"],
			["the list at a request", () => callerLeaves("the allowed list", identity({ cookie: "alice" })), "interrupted"],
			["the app's Effect at a reset", () => callerLeaves("the app's reset hook", resetPassword("bob", ["bob"])), "interrupted"],
		]);
	},
);
