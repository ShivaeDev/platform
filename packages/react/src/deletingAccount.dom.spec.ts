import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { notesApp } from "#test/notes/story.ts";
import { opens } from "#test/notes/traits.ts";

const GONE = "Your account is gone.";
const accountIsOpen = opens("alice", "/account");

notesApp.it("deleting her account leads to sign-in and says that it is gone", [accountIsOpen], function* ({ alice }) {
	yield* alice.presses("Delete account");

	yield* outcomes([
		["address", () => alice.addressInFull(), "/sign-in"],
		["notices", () => alice.notices(), [GONE]],
	]);
});

notesApp.it(
	"an app that learns that her account is gone before the deletion has answered says so once",
	[accountIsOpen],
	function* ({ alice, theServer }) {
		yield* theServer.holdsNext("delete-account", "after it is stored");
		yield* alice.presses("Delete account");
		expect(yield* alice.notices()).toStrictEqual([]);

		yield* alice.comesBack();
		yield* outcomes([
			["address", () => alice.addressInFull(), "/sign-in"],
			["notices", () => alice.notices(), [GONE]],
		]);

		yield* theServer.letsGo("delete-account");

		expect(yield* alice.notices()).toStrictEqual([GONE]);
	},
);

notesApp.it(
	"after a deletion the server refused, a session that ends later says nothing of it and leads back to her page",
	[accountIsOpen],
	function* ({ alice, theServer }) {
		yield* theServer.stopsAnswering("delete-account");
		yield* alice.presses("Delete account");
		expect(yield* alice.page()).toBe("Your account");

		yield* theServer.endsTheSessionsOf("alice");
		yield* alice.comesBack();

		yield* outcomes([
			["address", () => alice.addressInFull(), "/sign-in?returnTo=%2Faccount"],
			["notices", () => alice.notices(), []],
		]);
	},
);

notesApp.it(
	"signing out while the deletion is still on its way does not say that her account is gone",
	[accountIsOpen],
	function* ({ alice, theServer }) {
		yield* theServer.holdsNext("delete-account");
		yield* alice.presses("Delete account");

		yield* alice.presses("Sign out");

		yield* outcomes([
			["address", () => alice.addressInFull(), "/sign-in"],
			["notices", () => alice.notices(), []],
		]);
	},
);
