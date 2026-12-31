import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { notesApp, onlyInReact } from "#test/notes/story.ts";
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
	expect(yield* alice.editor()).toMatchObject({ status: "Saving…", title: "Buy oat milk" });

	yield* alice.getsBackOnline();
	yield* alice.reloads();
	expect(yield* alice.editor()).toMatchObject({ status: "All changes saved", title: "Buy oat milk" });
});

onlyInReact(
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
