import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import {
	admittedSession,
	allowed,
	applicationRefusesNewSessions,
	membershipChecksDown,
	moreThanOnePageOfUnlistedUsers,
	organizationRule,
	signInPolicy,
} from "#test/sign-in-policy/story.ts";

signInPolicy.it(
	"with only alice on the list she signs in with GitHub and her next request succeeds, while bob's GitHub sign-in and dana's email sign-up are refused before a user is stored for them",
	[allowed("alice")],
	function* ({ request, signIn, signUpWithEmail, storedUsers }) {
		yield* outcomes([
			["alice's sign-in", () => signIn("alice"), "signed in"],
			["bob's sign-in", () => signIn("bob"), "refused"],
			["dana's sign-up", () => signUpWithEmail("dana"), "refused"],
			["alice's next request", () => request("alice"), "ok"],
			["stored users", () => storedUsers(), ["alice"]],
		]);
	},
);

signInPolicy.it(
	"removing bob from the list refuses his next request and his next sign-in, ends both his sessions, and leaves alice signed in",
	[allowed("alice", "bob"), admittedSession("alice"), admittedSession("bob", ["laptop", "phone"])],
	function* ({ remove, request, signIn, storedSessions }) {
		expect(yield* storedSessions("bob")).toStrictEqual(["laptop", "phone"]);

		yield* remove("bob");

		yield* outcomes([
			["alice's next request", () => request("alice"), "ok"],
			["bob signs in again", () => signIn("bob"), "refused"],
			["bob's next request", () => request("bob"), "unauthorized"],
			["bob's stored sessions", () => storedSessions("bob"), []],
		]);
	},
);

signInPolicy.it(
	"after alice leaves the organization her access lasts until the recheck interval passes, and then her request and her next sign-in are refused and her session ends",
	[organizationRule, admittedSession("alice")],
	function* ({ leaveOrganization, recheckIntervalPasses, request, signIn, storedSessions }) {
		yield* leaveOrganization("alice");
		yield* outcomes([
			["alice's request within the interval", () => request("alice"), "ok"],
			["alice's stored sessions within the interval", () => storedSessions("alice"), ["browser"]],
		]);

		yield* recheckIntervalPasses();

		yield* outcomes([
			["alice signs in again", () => signIn("alice"), "refused"],
			["alice's next request", () => request("alice"), "unauthorized"],
			["alice's stored sessions", () => storedSessions("alice"), []],
		]);
	},
);

signInPolicy.it(
	"while GitHub cannot answer membership checks, alice's request and sign-in and carol's first sign-in are answered unavailable, revoking stops, alice keeps her session and no user is stored for carol",
	[organizationRule, admittedSession("alice"), membershipChecksDown],
	function* ({ recheckIntervalPasses, request, revoke, signIn, storedSessions, storedUsers }) {
		yield* recheckIntervalPasses();

		yield* outcomes([
			["alice's next request", () => request("alice"), "auth unavailable"],
			["alice signs in again", () => signIn("alice"), "unavailable"],
			["carol's first sign-in", () => signIn("carol"), "unavailable"],
			["the revocation", () => revoke(), "stopped by a failed policy check"],
			["alice's stored sessions", () => storedSessions("alice"), ["browser"]],
			["stored users", () => storedUsers(), ["alice"]],
		]);
	},
);

signInPolicy.it(
	"revoking after bob and carol leave the list ends their three sessions and keeps alice's, and revoking again ends none",
	[allowed("alice", "bob", "carol"), admittedSession("alice"), admittedSession("bob", ["laptop", "phone"]), admittedSession("carol")],
	function* ({ remove, revoke, storedSessions }) {
		yield* outcomes([
			["bob's stored sessions before", () => storedSessions("bob"), ["laptop", "phone"]],
			["carol's stored sessions before", () => storedSessions("carol"), ["browser"]],
		]);

		yield* remove("bob", "carol");

		yield* outcomes([
			["the revocation", () => revoke(), { sessions: 3, users: 2 }],
			["alice's stored sessions", () => storedSessions("alice"), ["browser"]],
			["bob's stored sessions", () => storedSessions("bob"), []],
			["carol's stored sessions", () => storedSessions("carol"), []],
			["a second revocation", () => revoke(), { sessions: 0, users: 0 }],
		]);
	},
);

signInPolicy.it(
	"revoking reaches unlisted users beyond the first page it reads and keeps alice's session",
	[allowed("alice"), admittedSession("alice"), moreThanOnePageOfUnlistedUsers],
	function* ({ revoke, sessionHolders }) {
		yield* outcomes([
			["the revocation", () => revoke(), { sessions: 120, users: 120 }],
			["users still holding a session", () => sessionHolders(), ["alice"]],
		]);
	},
);

signInPolicy.it(
	"after the list turns malformed, alice's next request is answered auth unavailable, revoking stops with a configuration error and her session is kept",
	[allowed("alice"), admittedSession("alice")],
	function* ({ configureAccounts, request, revoke, storedSessions }) {
		yield* configureAccounts("github");

		yield* outcomes([
			["alice's next request", () => request("alice"), "auth unavailable"],
			["the revocation", () => revoke(), "stopped by a configuration error"],
			["alice's stored sessions", () => storedSessions("alice"), ["browser"]],
		]);
	},
);

signInPolicy.it(
	"the application's own session hook still refuses alice's next sign-in under an allowed list, so she gets no new session",
	[allowed("alice"), admittedSession("alice"), applicationRefusesNewSessions],
	function* ({ signIn, storedSessions }) {
		yield* outcomes([
			["alice's sign-in", () => signIn("alice"), "failed: unable_to_create_session"],
			["alice's stored sessions", () => storedSessions("alice"), ["browser"]],
		]);
	},
);

signInPolicy.it(
	"without an allowed list or rule, bob signs in with GitHub, dana signs up by email, and revoking ends neither's session",
	[],
	function* ({ request, revoke, signIn, signUpWithEmail, storedSessions }) {
		yield* outcomes([
			["bob's sign-in", () => signIn("bob"), "signed in"],
			["bob's next request", () => request("bob"), "ok"],
			["dana's sign-up", () => signUpWithEmail("dana"), "signed up"],
			["the revocation", () => revoke(), { sessions: 0, users: 0 }],
			["bob's stored sessions", () => storedSessions("bob"), ["browser"]],
			["dana's stored sessions", () => storedSessions("dana"), ["browser"]],
		]);
	},
);
