import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { notesApp } from "#test/notes/story.ts";
import { appHas, appHasBroken, has, hasBrokenDisk, isDownFor, note, opens, opensTheInstalledApp, pagesFailWith } from "#test/notes/traits.ts";

const NO_BAR = "Invalid count value: -1";
const OUTAGE = "Your notes are out of reach. Try again in a minute.";
const WRONG = "Something went wrong. Try again. Your notes are safe. Retry";
// The app's words come from its notice host, so an app without one falls back on the framework's.
const WRONG_WITHOUT_NOTICES = "Something went wrong. Try again. Retry";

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

		yield* alice.presses("Retry");
		yield* outcomes([
			["screen", () => alice.failureScreen(), { heading: "Note", says: WRONG }],
			["errors the server heard of", () => theServer.errorsHeard(), heard(NO_BAR, NO_BAR)],
		]);

		yield* alicesPhone.saves(1, { text: "chart: 3 1" });
		yield* alice.presses("Retry");
		yield* outcomes([
			["editor", () => alice.editor(), { status: "Unsaved changes", text: "chart: 3 1", title: "Buy oat milk" }],
			["chart", () => alice.region("Chart"), "███\n█"],
		]);

		yield* alicesPhone.saves(1, { text: "chart: -1" });
		expect(yield* theServer.errorsHeard()).toStrictEqual(heard(NO_BAR, NO_BAR, NO_BAR));
	},
);

notesApp.it(
	"links, Back and Forward lead out of a crashed page and into it again",
	[pagesFailWith(NO_BAR), has("alice", note("Sales", "chart: -1")), opens("alice", "/")],
	function* ({ alice }) {
		yield* alice.follows("Sales");
		yield* alice.follows("All notes");
		expect(yield* alice.list()).toStrictEqual(["Sales in Home"]);

		yield* alice.goesBack();
		expect(yield* alice.failureScreen()).toStrictEqual({ heading: "Note", says: WRONG });
		yield* alice.goesForward();
		expect(yield* alice.list()).toStrictEqual(["Sales in Home"]);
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

for (const [part, says] of [
	["menu", WRONG],
	["notice host", WRONG_WITHOUT_NOTICES],
] as const) {
	const message = `The ${part} is broken`;
	notesApp.it(
		`an app whose ${part} crashes still says so and is reported once per try, and Retry opens it once it is fixed`,
		[appHasBroken(part), pagesFailWith(message), milkIsOpen],
		function* ({ alice, theApp, theServer }) {
			yield* alice.presses("Retry");
			yield* outcomes([
				["screen", () => alice.failureScreen(), { heading: undefined, says }],
				["errors the server heard of", () => theServer.errorsHeard(), heard(message, message)],
			]);
			yield* theApp.isFixed();

			yield* alice.presses("Retry");

			expect(yield* alice.field("Title")).toBe("Buy milk");
		},
	);
}

notesApp.it(
	"Back leads out of an app whose menu crashed on the way to a page",
	[pagesFailWith("The menu is broken"), milkIsOpen],
	function* ({ alice, theApp }) {
		yield* theApp.breaksIts("menu");
		yield* alice.follows("All notes");
		expect(yield* alice.failureScreen()).toStrictEqual({ heading: undefined, says: WRONG });
		yield* theApp.isFixed();

		yield* alice.goesBack();

		expect(yield* alice.field("Title")).toBe("Buy milk");
	},
);

notesApp.it(
	"when the app's own failure screen crashes too, the framework's shows and both are reported",
	[
		appHas("failure screen"),
		appHasBroken("menu"),
		appHasBroken("failure screen"),
		pagesFailWith("The menu is broken", "The failure screen is broken"),
		milkIsOpen,
	],
	function* ({ alice, theServer }) {
		yield* outcomes([
			["screen", () => alice.failureScreen(), { heading: undefined, says: WRONG }],
			["errors the server heard of", () => theServer.errorsHeard(), heard("The failure screen is broken", "The menu is broken")],
		]);
	},
);

notesApp.it(
	"Retry reads a failed query of the menu again, so the app opens",
	[appHas("notebooks in the menu"), isDownFor("list"), pagesFailWith(OUTAGE), milkIsOpen],
	function* ({ alice, theServer }) {
		expect(yield* alice.failureScreen()).toStrictEqual({ heading: undefined, says: `${OUTAGE} Retry` });
		yield* theServer.answersAgain();

		yield* alice.presses("Retry");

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

		yield* alice.presses("Retry");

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

for (const [where, opened] of [
	["her browser", opens("alice", "/")],
	["the app installed on her phone", opensTheInstalledApp("alice")],
] as const) {
	notesApp.it(`errors and rejections nobody caught in ${where} reach the server under her name`, [notes, opened], function* ({ alice, theServer }) {
		yield* alice.pageFails("Cannot draw the clouds");
		yield* alice.pageRejects("Cannot reach the weather");

		expect(yield* theServer.errorsHeard()).toStrictEqual(heard("Cannot draw the clouds", "Cannot reach the weather"));
	});
}
