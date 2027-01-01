import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { notesApp } from "#test/notes/story.ts";
import { appHas, has, isDownFor, note, opens, pagesFailWith } from "#test/notes/traits.ts";

const OUTAGE = "Your notes are out of reach. Try again in a minute.";
const CRASH = "The notes server broke. We have been told.";
const LOCKED = "This note is locked.";

const notes = has("alice", note("Buy milk", "1 litre"), note("Call mum"));
const milkIsOpen = notesApp.traits(notes, opens("alice", "/notes/1"));
const milk = { status: "All changes saved", text: "1 litre", title: "Buy milk" };
const unsavedMilk = { status: "Unsaved changes", text: "1 litre", title: "Buy oat milk" };

for (const [failure, message, shown] of [
	["Conflict", "Somebody else is changing this note.", "Somebody else is changing this note."],
	["Crash", CRASH, `${CRASH} Your notes are safe.`],
] as const) {
	notesApp.it(
		`a note that cannot be read for ${failure} says why under the page's title, and Try again opens it once the server is well`,
		[pagesFailWith(message), notes, opens("alice", "/")],
		function* ({ alice, theServer }) {
			yield* theServer.fails("read", failure);
			yield* alice.follows("Buy milk");
			yield* outcomes([
				["screen", () => alice.failureScreen(), { heading: "Note", says: `${shown} Try again` }],
				["notices", () => alice.notices(), []],
				["errors the server heard of", () => theServer.errorsHeard(), []],
			]);

			yield* theServer.answersAgain();
			yield* alice.presses("Try again");

			expect(yield* alice.editor()).toStrictEqual(milk);
		},
	);
}

notesApp.it(
	"a refresh that fails leaves the note and her typing, and one notice with Try again until it works",
	[milkIsOpen],
	function* ({ alice, theServer }) {
		yield* alice.types("Title", "Buy oat milk");
		yield* theServer.fails("read", "Crash");

		yield* alice.presses("Refresh");
		yield* alice.presses("Try again");
		yield* outcomes([
			["editor", () => alice.editor(), unsavedMilk],
			["notices", () => alice.noticesInFull(), [[`${CRASH} Your notes are safe.`, "Try again"]]],
		]);

		yield* theServer.answersAgain();
		yield* alice.presses("Try again");

		yield* outcomes([
			["editor", () => alice.editor(), unsavedMilk],
			["notices", () => alice.notices(), []],
		]);
	},
);

notesApp.it(
	"a locked note says so in the app's own words, without a second try that could not help",
	[pagesFailWith(LOCKED), milkIsOpen],
	function* ({ alice, theServer }) {
		yield* theServer.fails("read", "NoteLocked");

		yield* alice.presses("Refresh");
		yield* outcomes([
			["editor", () => alice.editor(), milk],
			["notices", () => alice.noticesInFull(), [[`${LOCKED} Ask bob.`]]],
		]);

		yield* alice.follows("Next note");
		expect(yield* alice.failureScreen()).toStrictEqual({ heading: "Note", says: `${LOCKED} Ask bob.` });
	},
);

notesApp.it(
	"a part of the page that cannot be read says so in its place, and Try again fills it",
	[isDownFor("list"), milkIsOpen],
	function* ({ alice, theServer }) {
		yield* outcomes([
			["editor", () => alice.editor(), milk],
			["same notebook", () => alice.region("Same notebook"), `${OUTAGE} Try again`],
		]);

		yield* theServer.answersAgain();
		yield* alice.presses("Try again");

		expect(yield* alice.region("Same notebook")).toBe("Call mum");
	},
);

notesApp.it(
	"when nothing on her page can be read again, it all stays, one notice says so, and its Try again brings everything up to date",
	[milkIsOpen],
	function* ({ alice, theServer }) {
		yield* theServer.fails("read", "Outage");
		yield* theServer.stopsAnswering("list");
		yield* alice.losesTheConnection();
		yield* alice.getsBackOnline();
		yield* outcomes([
			["editor", () => alice.editor(), milk],
			["notices", () => alice.noticesInFull(), [[OUTAGE, "Try again"]]],
			["same notebook", () => alice.region("Same notebook"), "Call mum"],
		]);

		yield* theServer.answersAgain();
		yield* alice.presses("Try again");

		yield* outcomes([["notices", () => alice.notices(), []]]);
	},
);

notesApp.it(
	"an app's own words stand wherever a list is still on its way or cannot be read",
	[appHas("look for its lists"), milkIsOpen],
	function* ({ alice, theServer }) {
		yield* theServer.holdsNext("list");
		yield* alice.losesStoredData();
		yield* alice.reloads();
		expect(yield* alice.region("Same notebook")).toBe("Fetching your notes…");

		yield* theServer.stopsAnswering("list");
		yield* alice.losesStoredData();
		yield* alice.reloads();
		expect(yield* alice.region("Same notebook")).toBe(`Sorry! ${OUTAGE} Try again`);
	},
);

notesApp.it(
	"an app's own failure screen stands in for every page, under that page's title",
	[appHas("failure screen"), pagesFailWith(OUTAGE), isDownFor("list"), notes, opens("alice", "/")],
	function* ({ alice, theServer }) {
		expect(yield* alice.failureScreen()).toStrictEqual({ heading: "Your notes is having a bad day", says: OUTAGE });

		yield* theServer.answersAgain();
		yield* theServer.fails("read", "Outage");
		yield* alice.reloads();
		yield* alice.follows("Buy milk");

		expect(yield* alice.failureScreen()).toStrictEqual({ heading: "Note is having a bad day", says: OUTAGE });
	},
);

for (const [failure, message] of [
	["Outage", OUTAGE],
	["NoteSyncing", "This note is still on its way from your phone."],
] as const) {
	notesApp.it(
		`a note that cannot be read for ${failure} opens by itself once it can be, and so does its refresh`,
		[pagesFailWith(message), notes, opens("alice", "/")],
		function* ({ alice, theServer }) {
			yield* theServer.fails("read", failure);
			yield* alice.follows("Buy milk");
			yield* theServer.answersAgain();

			yield* alice.waits("10 seconds");

			expect(yield* alice.editor()).toStrictEqual(milk);

			yield* theServer.fails("read", failure);
			yield* alice.presses("Refresh");
			expect(yield* alice.notices()).toStrictEqual([message]);
			yield* theServer.answersAgain();

			yield* alice.waits("10 seconds");

			expect(yield* alice.notices()).toStrictEqual([]);
		},
	);
}

notesApp.it("a refusal that waiting does not change keeps its notice until she tries again", [milkIsOpen], function* ({ alice, theServer }) {
	yield* theServer.fails("read", "Conflict");
	yield* alice.presses("Refresh");
	yield* theServer.answersAgain();

	yield* alice.waits("1 minute");
	expect(yield* alice.noticesInFull()).toStrictEqual([["Somebody else is changing this note.", "Try again"]]);

	yield* alice.presses("Try again");
	expect(yield* alice.notices()).toStrictEqual([]);
});

notesApp.it(
	"while a part of the page is read again it still says that the server is out of reach",
	[isDownFor("list"), milkIsOpen],
	function* ({ alice, theServer }) {
		yield* theServer.answersAgain();
		yield* theServer.holdsNext("list");
		yield* alice.waits("10 seconds");
		expect(yield* alice.region("Same notebook")).toContain(OUTAGE);

		yield* theServer.letsGo("list");

		expect(yield* alice.region("Same notebook")).toBe("Call mum");
	},
);

notesApp.it(
	"a note she may no longer see becomes a page that is not there, even under a layout with its own error screen",
	[appHas("error screen"), pagesFailWith("not found"), milkIsOpen],
	function* ({ alice, theServer }) {
		yield* theServer.fails("read", "Forbidden");

		yield* alice.presses("Refresh");

		yield* outcomes([
			["screen", () => alice.failureScreen(), { heading: "There is no page here", says: undefined }],
			["errors the server heard of", () => theServer.errorsHeard(), []],
		]);
	},
);
