import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { notesApp } from "#test/notes/story.ts";
import { has, note, opens } from "#test/notes/traits.ts";

const listIsOpen = notesApp.traits(has("alice", note("Buy milk")), opens("alice", "/"));

notesApp.it("a new note joins the list under the name the server gave it and leaves an empty form", [listIsOpen], function* ({ alice }) {
	yield* alice.types("New note", "call mum");
	yield* alice.presses("Add item");
	yield* alice.types("Item 1", "Ask about Sunday");

	yield* alice.presses("Add note");

	yield* outcomes([
		["list", () => alice.list(), ["Buy milk in Home", "Call mum in Home"]],
		["new note", () => alice.newNote(), { items: [], status: "Added Call mum", title: "" }],
	]);
});

notesApp.it("what she types while a note is being added stays for the next one", [listIsOpen], function* ({ alice, theServer }) {
	yield* theServer.holdsNext("add");
	yield* alice.types("New note", "Call mum");
	yield* alice.presses("Add note");
	yield* alice.types("New note", "Water the plants");
	yield* theServer.letsGo("add");
	expect(yield* alice.newNote()).toStrictEqual({ items: [], status: "Added Call mum", title: "Water the plants" });

	yield* alice.presses("Add note");

	yield* outcomes([
		["list", () => alice.list(), ["Buy milk in Home", "Call mum in Home", "Water the plants in Home"]],
		["new note", () => alice.newNote(), { items: [], status: "Added Water the plants", title: "" }],
	]);
});

notesApp.it("a note goes into the notebook she picked last, after she had typed it", [listIsOpen], function* ({ alice }) {
	yield* alice.types("New note", "Send the invoice");
	yield* alice.picks("Notebook", "Work");

	yield* alice.presses("Add note");

	expect(yield* alice.list()).toStrictEqual(["Buy milk in Home", "Send the invoice in Work"]);
});

notesApp.it(
	"an unfinished note says what is missing in the app's own words, and the message moves with its item",
	[listIsOpen],
	function* ({ alice }) {
		yield* alice.presses("Add item");
		yield* alice.types("Item 1", "Ask about Sunday");
		yield* alice.presses("Add item");
		yield* alice.presses("Add note");
		yield* outcomes([
			["title error", () => alice.error("New note"), "Give your note a title"],
			["item 1 error", () => alice.error("Item 1"), ""],
			["item 2 error", () => alice.error("Item 2"), "Write something or remove this line"],
		]);

		yield* alice.presses("Move item 2 up");

		yield* outcomes([
			["item 1 error", () => alice.error("Item 1"), "Write something or remove this line"],
			["item 2 error", () => alice.error("Item 2"), ""],
		]);
	},
);

notesApp.it("a title she already used is pointed out while she types it", [listIsOpen], function* ({ alice }) {
	yield* alice.types("New note", "Buy milk");

	expect(yield* alice.error("New note")).toBe("You already have a note called Buy milk.");
});
