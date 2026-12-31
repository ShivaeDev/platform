import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { notesApp } from "#test/notes/story.ts";
import { has, note, opens } from "#test/notes/traits.ts";

const milkIsOpen = notesApp.traits(has("alice", note("Buy milk")), opens("alice", "/notes/1"));

notesApp.it(
	"her page stays until the server has signed her out, and the sign-in page then has nothing to return to",
	[milkIsOpen],
	function* ({ alice, theServer }) {
		yield* theServer.holdsNext("sign-out");
		yield* alice.presses("Sign out");
		yield* alice.presses("Sign out");
		yield* outcomes([
			["page", () => alice.page(), "Buy milk"],
			["sign-out", () => alice.region("Sign-out"), "Signing out…"],
		]);

		yield* theServer.letsGo("sign-out");

		yield* outcomes([
			["address", () => alice.addressInFull(), "/sign-in"],
			["page", () => alice.page(), "Sign in"],
			["sign-outs", () => theServer.timesAsked("sign-out"), 1],
		]);
	},
);

notesApp.it("alice signs out on one page, and her other page shows nothing of hers either", [milkIsOpen], function* ({ alice }) {
	yield* alice.opensTab("/");
	yield* alice.presses("Sign out");

	yield* alice.switchesTab();

	expect(yield* alice.page()).toBe("Sign in");
});

notesApp.it("a sign-out the server refuses says that she is still signed in, and she can go on", [milkIsOpen], function* ({ alice, theServer }) {
	yield* theServer.stopsAnswering("sign-out");
	yield* alice.types("Title", "Buy oat milk");

	yield* alice.presses("Sign out");
	yield* outcomes([
		["sign-out", () => alice.region("Sign-out"), "You are still signed in. Try again."],
		["title", () => alice.field("Title"), "Buy oat milk"],
	]);

	yield* alice.presses("Save");
	expect(yield* alice.editor()).toStrictEqual({ status: "All changes saved", text: "", title: "Buy oat milk" });
});

notesApp.it(
	"once the server has signed her out the sign-in page is there at once, without asking who is signed in",
	[milkIsOpen],
	function* ({ alice, theServer }) {
		yield* theServer.stopsAnswering("session");

		yield* alice.presses("Sign out");

		yield* outcomes([
			["address", () => alice.addressInFull(), "/sign-in"],
			["page", () => alice.page(), "Sign in"],
		]);
	},
);
