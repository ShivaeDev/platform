import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { NOTICE_SECONDS } from "#test/notes/drawnBy.ts";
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
	"a notice stays while she moves through the app or has the focus in it, goes when she dismisses it, and goes by itself after its time",
	[listIsOpen],
	function* ({ alice }) {
		yield* alice.presses("Delete Buy milk");
		yield* alice.presses("Delete Call mum");
		yield* alice.follows("Notebooks");
		expect(yield* alice.notices()).toStrictEqual(["Deleted Buy milk", "Deleted Call mum"]);

		yield* alice.dismisses("Deleted Buy milk");
		yield* alice.waits(`${NOTICE_SECONDS - 1} seconds`);
		expect(yield* alice.notices()).toStrictEqual(["Deleted Call mum"]);

		yield* alice.movesTo("Undo Call mum");
		yield* alice.waits("1 second");
		expect(yield* alice.notices()).toStrictEqual(["Deleted Call mum"]);

		yield* alice.movesAwayFrom("Undo Call mum");
		yield* alice.waits(`${NOTICE_SECONDS} seconds`);
		expect(yield* alice.notices()).toStrictEqual([]);
	},
);

notesApp.it(
	"an Undo that is answered after the notice's time still says why it was refused, for as long again",
	[listIsOpen],
	function* ({ alice, theServer }) {
		yield* alice.presses("Delete Buy milk");
		yield* alice.types("New note", "Buy milk");
		yield* alice.presses("Add note");
		yield* theServer.holdsNext("restore");
		yield* alice.waits(`${NOTICE_SECONDS - 1} seconds`);
		yield* alice.presses("Undo Buy milk");
		yield* alice.waits("5 minutes");
		expect(yield* alice.notices()).toStrictEqual(["Deleted Buy milk"]);

		yield* theServer.letsGo("restore");
		yield* alice.movesAwayFrom("Undo Buy milk");
		yield* alice.waits(`${NOTICE_SECONDS - 1} seconds`);
		expect(yield* alice.noticesInFull()).toStrictEqual([["Deleted Buy milk", "Undo Buy milk", "You already have a note called Buy milk."]]);

		yield* alice.waits("1 second");
		expect(yield* alice.notices()).toStrictEqual([]);
	},
);

notesApp.it("a note comes back although she dismisses its notice right after Undo", [listIsOpen], function* ({ alice, theServer }) {
	yield* alice.presses("Delete Buy milk");
	yield* theServer.holdsNext("restore");
	yield* alice.presses("Undo Buy milk");
	yield* alice.dismisses("Deleted Buy milk");
	expect(yield* alice.notices()).toStrictEqual([]);

	yield* theServer.letsGo("restore");

	expect(yield* alice.list()).toStrictEqual(["Call mum in Home", "Buy milk in Home"]);
});

notesApp.it("a deletion goes through and says so although she left the list before it was done", [listIsOpen], function* ({ alice, theServer }) {
	yield* theServer.holdsNext("remove");
	yield* alice.presses("Delete Buy milk");
	yield* alice.follows("Notebooks");

	yield* theServer.letsGo("remove");

	expect(yield* alice.notices()).toStrictEqual(["Deleted Buy milk"]);
	yield* alice.follows("All notes");
	expect(yield* alice.list()).toStrictEqual(["Call mum in Home"]);
});
