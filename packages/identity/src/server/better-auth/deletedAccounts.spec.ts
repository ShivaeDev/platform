import { Effect } from "effect";
import * as HttpStatus from "effect/http/HttpStatus";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import {
	alsoOnPhone,
	handOverFails,
	handOverGivesProjects,
	passwordless,
	pendingVerifications,
	requiredReviewAuthor,
} from "#test/account-deletion/dataTraits.ts";
import { accountDeletion } from "#test/account-deletion/story.ts";

const INCORRECT = "failed with bad request: The password is incorrect.";

accountDeletion.it(
	"alice deletes her account with her password: her note, her sign-in and her sessions on her laptop and her phone go, bob keeps his note and stays signed in, and her user, her role and the sessions list are announced",
	[alsoOnPhone],
	function* ({ announcedKeys, deleteAccount, request, sessionCheck, signIn, storedNotes }) {
		yield* outcomes([
			["stored notes before", storedNotes, ["alice's note", "bob's note"]],
			["alice's laptop before", () => request("alice"), "alice"],
			["alice's phone before", () => request("alice", "phone"), "alice"],
		]);

		const answer = yield* deleteAccount("alice");

		yield* outcomes([
			["answer", () => Effect.succeed(answer), "deleted"],
			["stored notes", storedNotes, ["bob's note"]],
			["alice signs in with her password", () => signIn("alice"), "refused with 401"],
			["alice's laptop", () => request("alice"), "failed with unauthorized"],
			["alice's phone", () => request("alice", "phone"), "failed with unauthorized"],
			["alice's session check", () => sessionCheck("alice"), "signed out"],
			["bob's session check", () => sessionCheck("bob"), "signed in"],
			["announced keys", announcedKeys, ["identity.users:alice", "identity.users", "identity.roles:alice", "identity.roles", "identity.sessions"]],
		]);
	},
);

accountDeletion.it(
	"the hand-over runs with alice's id before the erase, so the project it gives bob stays while her note goes",
	[handOverGivesProjects],
	function* ({ deleteAccount, storedNotes, storedProjectOwners }) {
		yield* deleteAccount("alice");

		yield* outcomes([
			["stored project owners", storedProjectOwners, ["bob", "bob"]],
			["stored notes", storedNotes, ["bob's note"]],
		]);
	},
);

accountDeletion.it(
	"when the hand-over fails, its own change rolls back with the deletion and alice still signs in with every row in place",
	[handOverFails],
	function* ({ announcedKeys, deleteAccount, signIn, storedNotes, storedProjectOwners }) {
		const answer = yield* deleteAccount("alice");

		yield* outcomes([
			["answer", () => Effect.succeed(answer), "failed with internal server error"],
			["stored project owners", storedProjectOwners, ["alice", "bob"]],
			["stored notes", storedNotes, ["alice's note", "bob's note"]],
			["alice signs in with her password", () => signIn("alice"), "signed in"],
			["announced keys", announcedKeys, []],
		]);
	},
);

accountDeletion.it(
	"when the last step fails because alice's review cannot lose its author, the hand-over's change and the erase roll back and alice still signs in with every row in place",
	[handOverGivesProjects, requiredReviewAuthor],
	function* ({ announcedKeys, deleteAccount, sessionCheck, signIn, storedNotes, storedProjectOwners }) {
		const answer = yield* deleteAccount("alice");

		yield* outcomes([
			["answer", () => Effect.succeed(answer), "failed with internal server error"],
			["stored project owners", storedProjectOwners, ["alice", "bob"]],
			["stored notes", storedNotes, ["alice's note", "bob's note"]],
			["alice's session check", () => sessionCheck("alice"), "signed in"],
			["alice signs in with her password", () => signIn("alice"), "signed in"],
			["announced keys", announcedKeys, []],
		]);
	},
);

accountDeletion.it(
	"a wrong, an empty and an overlong password are each refused in words alice can act on and delete nothing",
	[],
	function* ({ deleteAccount, sessionCheck, storedNotes }) {
		yield* outcomes([
			["wrong password", () => deleteAccount("alice", "wrong-password"), INCORRECT],
			["empty password", () => deleteAccount("alice", ""), "failed with bad request: Enter your current password."],
			["overlong password", () => deleteAccount("alice", "x".repeat(1000)), "failed with bad request: Enter your current password."],
			["stored notes", storedNotes, ["alice's note", "bob's note"]],
			["alice's session check", () => sessionCheck("alice"), "signed in"],
		]);
	},
);

accountDeletion.it(
	"an account without a password is refused its deletion and keeps its note",
	[passwordless],
	function* ({ deleteAccount, sessionCheck, storedNotes }) {
		const answer = yield* deleteAccount("alice");

		yield* outcomes([
			["answer", () => Effect.succeed(answer), "failed with precondition failed: This account has no password to confirm its deletion with."],
			["stored notes", storedNotes, ["alice's note", "bob's note"]],
			["alice's session check", () => sessionCheck("alice"), "signed in"],
		]);
	},
);

accountDeletion.it(
	"deleting alice's account removes her pending password reset, email code and change-email code and keeps those of bob and of mary-alice, whose address ends in alice's",
	[pendingVerifications],
	function* ({ deleteAccount, storedVerifications }) {
		expect(yield* storedVerifications()).toStrictEqual([
			"change-email-otp-alice:alice-new@deletion.test",
			"change-email-otp-bob:bob-new@deletion.test",
			"email-verification-otp-alice@deletion.test",
			"email-verification-otp-bob@deletion.test",
			"email-verification-otp-mary-alice@deletion.test",
			"reset-password:alice-token",
			"reset-password:bob-token",
		]);

		yield* deleteAccount("alice");

		expect(yield* storedVerifications()).toStrictEqual([
			"change-email-otp-bob:bob-new@deletion.test",
			"email-verification-otp-bob@deletion.test",
			"email-verification-otp-mary-alice@deletion.test",
			"reset-password:bob-token",
		]);
	},
);

accountDeletion.it(
	"Better Auth's own deletion routes stay closed to alice, although the options enable user.deleteUser, and to bob, an administrator, and alice keeps her account",
	[],
	function* ({ deleteThroughBetterAuth, removeThroughAdmin, sessionCheck, storedNotes }) {
		yield* outcomes([
			["alice posts to /delete-user", () => deleteThroughBetterAuth("alice"), HttpStatus.fromLiteral("NotFound")],
			["bob posts to /admin/remove-user", () => removeThroughAdmin("bob", "alice"), HttpStatus.fromLiteral("NotFound")],
			["alice's session check", () => sessionCheck("alice"), "signed in"],
			["stored notes", storedNotes, ["alice's note", "bob's note"]],
		]);
	},
);

accountDeletion.it(
	"after three wrong passwords even alice's right one is refused for trying too often while bob's is still checked, and ten seconds later hers deletes her account",
	[],
	function* ({ deleteAccount, storedNotes, waits }) {
		for (let attempt = 0; attempt < 3; attempt += 1) {
			expect(yield* deleteAccount("alice", "wrong-password")).toBe(INCORRECT);
		}

		yield* outcomes([
			["alice's right password", () => deleteAccount("alice"), "failed with too many requests: Too many attempts. Wait a moment and try again."],
			["bob's wrong password", () => deleteAccount("bob", "wrong-password"), INCORRECT],
		]);

		yield* waits("10 seconds");

		yield* outcomes([
			["alice's right password after the wait", () => deleteAccount("alice"), "deleted"],
			["stored notes", storedNotes, ["bob's note"]],
		]);
	},
);

accountDeletion.it(
	"alice's wrong and correct passwords reach no span attribute, span event or log line while her deletion is traced",
	[],
	function* ({ deleteAccount, diagnostics }) {
		yield* deleteAccount("alice", "alice-mistyped-password");
		yield* deleteAccount("alice");

		const { logs, spanNames, spans } = yield* diagnostics();
		yield* outcomes([
			["traced deletion", () => Effect.succeed(spanNames), expect.arrayContaining(["Identity.deleteAccount", "Identity.confirmPassword"])],
			["span attributes and events", () => Effect.succeed(spans), expect.not.stringMatching(/alice-mistyped-password|alice-current-password/u)],
			["log lines", () => Effect.succeed(logs), expect.not.stringMatching(/alice-mistyped-password|alice-current-password/u)],
		]);
	},
);
