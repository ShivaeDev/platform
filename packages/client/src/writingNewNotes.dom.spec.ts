import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { notesApp } from "#test/notes/story.ts";
import { blocksStorage, has, note, opens } from "#test/notes/traits.ts";

const listIsOpen = notesApp.traits(has("alice", note("Buy milk")), opens("alice", "/"));

// A form of Effect UI has no lists of objects, because no app asks for one.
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
	yield* alice.picks("Work");

	yield* alice.presses("Add note");

	yield* outcomes([
		["list", () => alice.list(), ["Buy milk in Home", "Send the invoice in Work"]],
		["new note", () => alice.newNote(), { items: [], status: "Added Send the invoice to Work", title: "" }],
	]);
});
