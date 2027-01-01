import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { notesApp } from "#test/notes/story.ts";
import { appHas, appHasBroken, has, hasBrokenDisk, isDownFor, note, opens, pagesFailWith } from "#test/notes/traits.ts";

const NO_BAR = "Invalid count value: -1";
const OUTAGE = "Your notes are out of reach. Try again in a minute.";
const WRONG = "Something went wrong. Try again. Your notes are safe. Try again";

const notes = has("alice", note("Buy milk", "1 litre"), note("Call mum"));
const milkIsOpen = notesApp.traits(notes, opens("alice", "/notes/1"));

function heard(...messages: readonly string[]) {
	return messages.map((message) => ({ message, user: "alice" }));
}

notesApp.it(
	"a page that crashes while she writes says so inside the app and is reported once per try, and her words are there once it works again",
	[pagesFailWith(NO_BAR), milkIsOpen],
	function* ({ alice, alicesPhone, theServer }) {
		yield* alice.types("Title", "Buy oat milk");
		yield* alicesPhone.saves(1, { text: "chart: 3 -1" });
		yield* outcomes([
			["screen", () => alice.failureScreen(), { heading: "Note", says: WRONG }],
			["errors the server heard of", () => theServer.errorsHeard(), heard(NO_BAR)],
		]);

		yield* alice.presses("Try again");
		yield* outcomes([
			["screen", () => alice.failureScreen(), { heading: "Note", says: WRONG }],
			["errors the server heard of", () => theServer.errorsHeard(), heard(NO_BAR, NO_BAR)],
		]);

		yield* alicesPhone.saves(1, { text: "chart: 3 1" });
		yield* alice.presses("Try again");
		yield* outcomes([
			["editor", () => alice.editor(), { status: "Unsaved changes", text: "chart: 3 1", title: "Buy oat milk" }],
			["chart", () => alice.region("Chart"), "███\n█"],
		]);

		yield* alicesPhone.saves(1, { text: "chart: -1" });
		expect(yield* theServer.errorsHeard()).toStrictEqual(heard(NO_BAR, NO_BAR, NO_BAR));
	},
);

notesApp.it(
	"a layout's own error screen shows the crash of a page below it, and opens the page once it works again",
	[appHas("error screen"), pagesFailWith(NO_BAR), has("alice", note("Sales", "chart: -1")), opens("alice", "/notes/1")],
	function* ({ alice, alicesPhone, theServer }) {
		yield* outcomes([
			["screen", () => alice.failureScreen(), { heading: "This note cannot be shown", says: `RangeError: ${NO_BAR}` }],
			["errors the server heard of", () => theServer.errorsHeard(), heard(NO_BAR)],
		]);
		yield* alicesPhone.saves(1, { text: "chart: 2" });

		yield* alice.presses("Show it again");

		expect(yield* alice.region("Chart")).toBe("██");
	},
);

notesApp.it(
	"an app whose notice host crashes says so in the framework's words, and Try again opens it once it is fixed",
	[appHasBroken("notice host"), pagesFailWith("The notice host is broken"), milkIsOpen],
	function* ({ alice, theApp }) {
		expect(yield* alice.failureScreen()).toStrictEqual({ heading: undefined, says: "Something went wrong. Try again. Try again" });
		yield* theApp.isFixed();

		yield* alice.presses("Try again");

		expect(yield* alice.field("Title")).toBe("Buy milk");
	},
);

notesApp.it(
	"a second try reads a failed query of the menu again, so the app opens",
	[appHas("notebooks in the menu"), isDownFor("list"), pagesFailWith(OUTAGE), milkIsOpen],
	function* ({ alice, theServer }) {
		expect(yield* alice.failureScreen()).toStrictEqual({ heading: undefined, says: `${OUTAGE} Try again` });
		yield* theServer.answersAgain();

		yield* alice.presses("Try again");

		yield* outcomes([
			["notebooks", () => alice.region("Notebooks"), "Home: 2"],
			["title", () => alice.field("Title"), "Buy milk"],
		]);
	},
);

notesApp.it(
	"a read that crashes in her browser says so in its place and is reported once per try, beside a list that still works",
	[hasBrokenDisk("alice", "The disk is gone"), notes, opens("alice", "/")],
	function* ({ alice, theServer }) {
		yield* outcomes([
			["list", () => alice.list(), ["Buy milk in Home", "Call mum in Home"]],
			["free space", () => alice.region("Free space"), WRONG],
			["errors the server heard of", () => theServer.errorsHeard(), heard("The disk is gone")],
		]);

		yield* alice.presses("Try again");

		yield* outcomes([
			["free space", () => alice.region("Free space"), WRONG],
			["errors the server heard of", () => theServer.errorsHeard(), heard("The disk is gone", "The disk is gone")],
		]);
	},
);

notesApp.it(
	"a command that crashes in her browser is reported each time, also when the app says nothing about it",
	[hasBrokenDisk("alice", "The disk is gone"), notes, opens("alice", "/account")],
	function* ({ alice, theServer }) {
		expect(yield* theServer.errorsHeard()).toStrictEqual([]);

		yield* alice.presses("Keep my notes on this device");
		yield* alice.presses("Keep my notes on this device");

		yield* outcomes([
			["notices", () => alice.notices(), []],
			["errors the server heard of", () => theServer.errorsHeard(), heard("The disk is gone", "The disk is gone")],
		]);
	},
);
