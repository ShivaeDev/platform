import { Effect } from "effect";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { aliceAssignsRoles } from "#test/account-deletion/aliceAssignsRoles.ts";
import { accountDeletion } from "#test/account-deletion/story.ts";

const REFUSED = "failed with precondition failed: You are the last person who can assign roles. Give that role to someone else first.";

accountDeletion.it(
	"bob, the only admin, is refused when he deletes his account while alice remains, and keeps his account and session",
	[],
	function* ({ deleteAccount, sessionCheck, signIn, storedNotes }) {
		const answer = yield* deleteAccount("bob");

		yield* outcomes([
			["answer", () => Effect.succeed(answer), REFUSED],
			["bob's session", () => sessionCheck("bob"), "signed in"],
			["bob signs in with his password", () => signIn("bob"), "signed in"],
			["stored notes", storedNotes, ["alice's note", "bob's note"]],
		]);
	},
);

accountDeletion.it("once alice has deleted her account, bob, the only user left, deletes his own", [], function* ({ deleteAccount, storedNotes }) {
	yield* outcomes([
		["alice deletes her account", () => deleteAccount("alice"), "deleted"],
		["bob deletes his account", () => deleteAccount("bob"), "deleted"],
		["stored notes", storedNotes, []],
	]);
});

accountDeletion.it(
	"bob deletes his account while alice, also an admin, can still assign roles",
	[aliceAssignsRoles],
	function* ({ deleteAccount, sessionCheck, storedNotes }) {
		yield* outcomes([
			["bob deletes his account", () => deleteAccount("bob"), "deleted"],
			["bob's session", () => sessionCheck("bob"), "signed out"],
			["stored notes", storedNotes, ["alice's note"]],
		]);
	},
);
