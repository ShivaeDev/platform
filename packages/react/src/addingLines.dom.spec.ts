import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { notesApp } from "#test/notes/story.ts";
import { has, note, opens } from "#test/notes/traits.ts";

const twoNotes = has("alice", note("Buy milk", "1 litre"), note("Call mum", "On Sunday"));

notesApp.it(
	"a line she adds goes behind the text the note has at that moment, and its form closes and comes back empty",
	[twoNotes, opens("alice", "/notes/1")],
	function* ({ alice, alicesPhone }) {
		yield* alice.presses("Add a line");
		yield* alice.types("Line", "and bread");
		yield* alicesPhone.saves(1, { text: "2 litres" });

		yield* alice.presses("Add it");

		yield* outcomes([
			["editor", () => alice.editor(), { status: "All changes saved", text: "2 litres, and bread", title: "Buy milk" }],
			["stored", () => alice.storedInTheBrowser(), []],
			["notices", () => alice.notices(), []],
		]);
		yield* alice.presses("Add a line");
		expect(yield* alice.field("Line")).toBe("");
	},
);

notesApp.it("an empty line is refused at its own field, and nothing is saved", [twoNotes, opens("alice", "/notes/1")], function* ({ alice }) {
	yield* alice.presses("Add a line");

	yield* alice.presses("Add it");

	yield* outcomes([
		["error", () => alice.error("Line"), "Write something first"],
		["text", () => alice.field("Text"), "1 litre"],
	]);
});

notesApp.it(
	"a line she began for one note waits at that note after a reload, and shows at no other",
	[twoNotes, opens("alice", "/notes/1")],
	function* ({ alice }) {
		yield* alice.presses("Add a line");
		yield* alice.types("Line", "and bread");

		yield* alice.opensTab("/notes/2");
		yield* alice.presses("Add a line");
		expect(yield* alice.field("Line")).toBe("");

		yield* alice.opensTab("/notes/1");
		yield* alice.presses("Add a line");
		expect(yield* alice.field("Line")).toBe("and bread");
	},
);
