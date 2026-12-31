import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { notesApp, onlyInReact } from "#test/notes/story.ts";
import { blocksStorage, has, note, opens } from "#test/notes/traits.ts";

const listIsOpen = notesApp.traits(has("alice", note("Buy milk")), opens("alice", "/"));

// A form of Effect UI has no lists of objects, because no app asks for one.
onlyInReact(
	"a new note joins the list under the name the server gave it and leaves an empty form, with her still on its button",
	[listIsOpen],
	function* ({ alice }) {
		yield* alice.types("New note", "call mum");
		yield* alice.presses("Add item");
		yield* alice.types("Item 1", "Ask about Sunday");

		yield* alice.presses("Add note");

		yield* outcomes([
			["focus", () => alice.focus(), "Add note"],
			["list", () => alice.list(), ["Buy milk in Home", "Call mum in Home"]],
			["new note", () => alice.newNote(), { items: [], status: "Added Call mum to Home", title: "" }],
		]);
	},
);

for (const [browser, given] of [
	["", []],
	[", also in a browser that blocks storage", [blocksStorage("alice")]],
] as const) {
	notesApp.it(
		`what she types while a note is being added stays for the next one${browser}`,
		[...given, listIsOpen],
		function* ({ alice, theServer }) {
			yield* theServer.holdsNext("add");
			yield* alice.types("New note", "Call mum");
			yield* alice.presses("Add note");
			yield* alice.types("New note", "Water the plants");
			yield* theServer.letsGo("add");
			expect(yield* alice.newNote()).toStrictEqual({ items: [], status: "Added Call mum to Home", title: "Water the plants" });

			yield* alice.presses("Add note");

			yield* outcomes([
				["list", () => alice.list(), ["Buy milk in Home", "Call mum in Home", "Water the plants in Home"]],
				["new note", () => alice.newNote(), { items: [], status: "Added Water the plants to Home", title: "" }],
			]);
		},
	);
}

onlyInReact(
	"a line she writes while a note is being added starts the next note, and the title of the added one does not come back",
	[listIsOpen],
	function* ({ alice, theServer }) {
		yield* theServer.holdsNext("add");
		yield* alice.types("New note", "Call mum");
		yield* alice.presses("Add note");
		yield* alice.presses("Add item");
		yield* alice.types("Item 1", "Ask about Sunday");

		yield* theServer.letsGo("add");
		expect(yield* alice.newNote()).toStrictEqual({ items: ["Ask about Sunday"], status: "Added Call mum to Home", title: "" });

		yield* alice.reloads();

		expect(yield* alice.newNote()).toStrictEqual({ items: ["Ask about Sunday"], status: "", title: "" });
	},
);

notesApp.it(
	"a form she opens again while her note is still being added is empty once it has been added",
	[listIsOpen],
	function* ({ alice, theServer }) {
		yield* theServer.holdsNext("add");
		yield* alice.types("New note", "Call mum");
		yield* alice.presses("Add note");
		yield* alice.follows("Your account");
		yield* alice.follows("All notes");
		expect(yield* alice.field("New note")).toBe("Call mum");

		yield* theServer.letsGo("add");

		yield* outcomes([
			["list", () => alice.list(), ["Buy milk in Home", "Call mum in Home"]],
			["new note", () => alice.field("New note"), ""],
		]);
	},
);

notesApp.it("a note goes into the notebook she picked last, after she had typed it", [listIsOpen], function* ({ alice }) {
	yield* alice.types("New note", "Send the invoice");
	yield* alice.picks("Notebook", "Work");

	yield* alice.presses("Add note");

	yield* outcomes([
		["list", () => alice.list(), ["Buy milk in Home", "Send the invoice in Work"]],
		["new note", () => alice.newNote(), { items: [], status: "Added Send the invoice to Work", title: "" }],
	]);
});

onlyInReact(
	"an unfinished note says what is missing in the app's own words and puts her in its first wrong field",
	[listIsOpen],
	function* ({ alice }) {
		yield* alice.presses("Add item");
		yield* alice.types("Item 1", "Ask about Sunday");
		yield* alice.presses("Add item");
		yield* alice.presses("Add note");
		yield* outcomes([
			["focus", () => alice.focus(), "New note"],
			["title error", () => alice.error("New note"), "Give your note a title"],
			["item 1 error", () => alice.error("Item 1"), ""],
			["item 2 error", () => alice.error("Item 2"), "Write something or remove this line"],
		]);
	},
);

onlyInReact("a refused item says why at its own line, and the message moves with it", [listIsOpen], function* ({ alice }) {
	yield* alice.types("New note", "Shopping");
	yield* alice.presses("Add item");
	yield* alice.types("Item 1", "Eggs");
	yield* alice.presses("Add item");
	yield* alice.types("Item 2", "Flour");
	yield* alice.presses("Add item");
	yield* alice.types("Item 3", "Eggs");
	yield* alice.presses("Add note");
	expect(yield* alice.error("Item 3")).toBe("Eggs is already on this note.");

	yield* alice.presses("Move item 3 up");

	yield* outcomes([
		["item 2 error", () => alice.error("Item 2"), "Eggs is already on this note."],
		["item 3 error", () => alice.error("Item 3"), ""],
	]);
});
