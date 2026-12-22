import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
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

notesApp.it(
	"a connection lost for a moment is not worth a word, and what she missed still arrives",
	[hasMilk, opens("alice", "/")],
	function* ({ alice, alicesPhone }) {
		yield* alice.losesTheConnectionBriefly();
		expect(yield* alice.region("Connection")).toBe("");

		yield* alice.waits("1 second");
		yield* alicesPhone.saves(1, { title: "Buy oat milk" });
		expect(yield* alice.list()).toStrictEqual(["Buy oat milk in Home"]);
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
