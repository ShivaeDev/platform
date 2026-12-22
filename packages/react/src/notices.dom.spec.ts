import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { notesApp } from "#test/notes/story.ts";
import { has, note, opens } from "#test/notes/traits.ts";

const listIsOpen = notesApp.traits(has("alice", note("Buy milk"), note("Call mum")), opens("alice", "/"));

notesApp.it(
	"alice deletes two notes and undoes both: one comes back, the other says on its own notice why it cannot",
	[listIsOpen],
	function* ({ alice }) {
		yield* alice.presses("Delete Buy milk");
		yield* alice.presses("Delete Call mum");
		yield* outcomes([
			["list", () => alice.list(), []],
			[
				"notices",
				() => alice.noticesInFull(),
				[
					["Deleted Buy milk", "Undo Buy milk"],
					["Deleted Call mum", "Undo Call mum"],
				],
			],
		]);
		yield* alice.types("New note", "Buy milk");
		yield* alice.presses("Add note");

		yield* alice.presses("Undo Buy milk");
		yield* alice.presses("Undo Call mum");

		yield* outcomes([
			["list", () => alice.list(), ["Buy milk in Home", "Call mum in Home"]],
			[
				"notices",
				() => alice.noticesInFull(),
				[
					["Deleted Buy milk", "Undo Buy milk", "You already have a note called Buy milk."],
					["Deleted Call mum", "Undo Call mum", "It is back."],
				],
			],
		]);
	},
);

notesApp.it(
	"a notice stays while she moves through the app, goes when she dismisses it, and goes by itself after its minute",
	[listIsOpen],
	function* ({ alice }) {
		yield* alice.presses("Delete Buy milk");
		yield* alice.presses("Delete Call mum");
		yield* alice.follows("Notebooks");
		expect(yield* alice.notices()).toStrictEqual(["Deleted Buy milk", "Deleted Call mum"]);

		yield* alice.dismisses("Deleted Buy milk");
		yield* alice.waits("59 seconds");
		expect(yield* alice.notices()).toStrictEqual(["Deleted Call mum"]);

		yield* alice.waits("1 second");
		expect(yield* alice.notices()).toStrictEqual([]);
	},
);

notesApp.it("the next person on the same browser sees none of alice's notices", [listIsOpen], function* ({ alice, bob }) {
	yield* alice.presses("Delete Buy milk");
	yield* alice.presses("Sign out");

	yield* bob.signsInOn("alice");

	expect(yield* bob.notices()).toStrictEqual([]);
});

notesApp.it("a tab closes cleanly while its notices still show", [listIsOpen], function* ({ alice }) {
	yield* alice.presses("Delete Buy milk");

	yield* alice.closesTheTab();

	yield* alice.opensTab("/");
	yield* outcomes([
		["list", () => alice.list(), ["Call mum in Home"]],
		["notices", () => alice.notices(), []],
	]);
});
