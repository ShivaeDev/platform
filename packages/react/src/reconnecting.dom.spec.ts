import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { drawnBy } from "#test/notes/drawnBy.ts";
import { notesApp } from "#test/notes/story.ts";
import { has, note, opens } from "#test/notes/traits.ts";

const hasMilk = has("alice", note("Buy milk"));

notesApp.it(
	"without a connection her notes stay with word that the app reconnects, and then show what changed meanwhile",
	[hasMilk, opens("alice", "/")],
	function* ({ alice, alicesPhone }) {
		yield* alice.losesTheConnection();
		yield* alicesPhone.saves(1, { title: "Buy oat milk" });
		yield* outcomes([
			["connection", () => alice.region("Connection"), "Reconnecting…"],
			["list", () => alice.list(), ["Buy milk in Home"]],
		]);

		yield* alice.getsBackOnline();

		yield* outcomes([
			["connection", () => alice.region("Connection"), ""],
			["list", () => alice.list(), ["Buy oat milk in Home"]],
		]);
	},
);

notesApp.it("a save without a connection goes out once she is back online", [hasMilk, opens("alice", "/notes/1")], function* ({ alice }) {
	yield* alice.losesTheConnection();
	yield* alice.types("Title", "Buy oat milk");
	yield* alice.presses("Save");
	expect(yield* alice.editor()).toMatchObject({ status: "One moment…", title: "Buy oat milk" });

	yield* alice.getsBackOnline();
	yield* alice.reloads();
	expect(yield* alice.editor()).toMatchObject({ status: "All changes saved", title: "Buy oat milk" });
});

notesApp.it(
	"a save that waits too long for the connection gives up, says so and leaves her words",
	[hasMilk, opens("alice", "/notes/1")],
	function* ({ alice }) {
		yield* alice.losesTheConnection();
		yield* alice.types("Title", "Buy oat milk");
		yield* alice.presses("Save");

		yield* alice.waits("10 seconds");

		yield* outcomes([
			["editor", () => alice.editor(), { status: "Unsaved changes", text: "", title: "Buy oat milk" }],
			["notices", () => alice.notices(), ["Could not reach the server. Check your connection and try again."]],
		]);
	},
);

notesApp.it(
	"she writes a note after a long stay on a page that shows none, over the connection she came with",
	[hasMilk, opens("alice", "/")],
	function* ({ alice }) {
		yield* alice.follows("Your account");
		yield* alice.waits("6 minutes");
		yield* alice.lingers();

		yield* alice.follows("All notes");
		yield* alice.types("New note", "Call mum");
		yield* alice.presses("Add note");

		yield* outcomes([
			["list", () => alice.list(), ["Buy milk in Home", "Call mum in Home"]],
			["connections", () => alice.timesConnected(), 1],
		]);
	},
);

const LOST = "No connection. What you see may be out of date until there is one again.";
const UNREACHABLE = "Could not reach the server. Check your connection and try again.";
const UNANSWERED = "The connection broke before the answer came. It may have worked, so have a look before you try again.";

if (drawnBy === "effect-ui") {
	notesApp.it(
		"a list that nothing refreshes says so after four seconds without a connection, and no longer once there is one",
		[hasMilk, opens("alice", "/")],
		function* ({ alice }) {
			yield* alice.losesTheConnection();
			yield* alice.waits("3 seconds");
			expect(yield* alice.notices()).toStrictEqual([]);
			yield* alice.waits("1 second");
			expect(yield* alice.notices()).toStrictEqual([LOST]);

			yield* alice.getsBackOnline();
			expect(yield* alice.notices()).toStrictEqual([]);
		},
	);

	notesApp.it(
		"what she did without a connection waits in one notice, and one second try does all of it",
		[has("alice", note("Buy milk"), note("Call mum"), note("Water the plants")), opens("alice", "/")],
		function* ({ alice }) {
			yield* alice.losesTheConnection();
			yield* alice.presses("Delete Buy milk");
			yield* alice.waits("2 seconds");
			yield* alice.presses("Delete Call mum");
			yield* alice.waits("10 seconds");
			expect(yield* alice.noticesInFull()).toStrictEqual([[UNREACHABLE, "Try again"]]);

			yield* alice.getsBackOnline();
			yield* alice.presses("Try again");
			yield* outcomes([
				["list", () => alice.list(), ["Water the plants in Home"]],
				["notices", () => alice.notices(), ["Deleted Buy milk", "Deleted Call mum"]],
			]);
		},
	);

	notesApp.it(
		"a change that was stored while its answer got lost says that it may have worked, and she finds it once she is back",
		[has("alice", note("Buy milk", "1 litre")), opens("alice", "/notes/1")],
		function* ({ alice, theServer }) {
			yield* theServer.holdsNext("save", "after it is stored");
			yield* alice.presses("Clear text");
			yield* alice.losesTheConnection();
			yield* alice.waits("1 second");
			expect(yield* alice.noticesInFull()).toStrictEqual([[UNANSWERED, "Try again"]]);

			yield* alice.getsBackOnline();
			expect(yield* alice.field("Text")).toBe("");
			// The version she saved over is not the stored one any more, so a second save changes nothing.
			yield* alice.presses("Try again");
			expect(yield* alice.notices()).toStrictEqual(["This note changed on another device. Look at it again before you save."]);
		},
	);
}
