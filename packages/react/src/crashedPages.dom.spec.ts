import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { NOT_OPENED } from "#test/notes/drawnBy.ts";
import { notesApp } from "#test/notes/story.ts";
import { appHas, appHasBroken, has, note, opens, opensTheInstalledApp, pagesFailWith } from "#test/notes/traits.ts";

const NO_BAR = "Invalid count value: -1";
const WRONG = "Something went wrong. Try again. Your notes are safe. Try again";

const notes = has("alice", note("Buy milk", "1 litre"), note("Call mum"));
const milkIsOpen = notesApp.traits(notes, opens("alice", "/notes/1"));

function heard(...messages: readonly string[]) {
	return messages.map((message) => ({ message, user: "alice" }));
}

notesApp.it(
	"a page that crashes says so below the menu and is reported once per try, and Try again shows it once it works again",
	[pagesFailWith(NO_BAR), has("alice", note("Sales", "chart: -1")), opens("alice", "/notes/1")],
	function* ({ alice, alicesPhone, theServer }) {
		yield* alice.presses("Try again");
		yield* outcomes([
			["screen", () => alice.failureScreen(), expect.objectContaining({ says: WRONG })],
			["menu", () => alice.region("Account"), expect.stringContaining("All notes")],
			["errors the server heard of", () => theServer.errorsHeard(), heard(NO_BAR, NO_BAR)],
		]);
		yield* alicesPhone.saves(1, { text: "chart: 2" });

		yield* alice.presses("Try again");

		expect(yield* alice.region("Chart")).toBe("██");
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
		expect(yield* alice.failureScreen()).toMatchObject({ says: WRONG });
		yield* alice.goesForward();
		expect(yield* alice.list()).toStrictEqual(["Sales in Home"]);
	},
);

notesApp.it(
	"an app whose menu crashes still says so and is reported once per try, and Try again opens it once it is fixed",
	[appHasBroken("menu"), pagesFailWith("The menu is broken"), milkIsOpen],
	function* ({ alice, theApp, theServer }) {
		yield* alice.presses("Try again");
		yield* outcomes([
			["screen", () => alice.failureScreen(), { heading: NOT_OPENED, says: WRONG }],
			["errors the server heard of", () => theServer.errorsHeard(), heard("The menu is broken", "The menu is broken")],
		]);
		yield* theApp.isFixed();

		yield* alice.presses("Try again");

		expect(yield* alice.field("Title")).toBe("Buy milk");
	},
);

notesApp.it(
	"Back leads out of an app whose menu crashed on the way to a page",
	[pagesFailWith("The menu is broken"), milkIsOpen],
	function* ({ alice, theApp }) {
		yield* theApp.breaksIts("menu");
		yield* alice.follows("All notes");
		expect(yield* alice.failureScreen()).toStrictEqual({ heading: NOT_OPENED, says: WRONG });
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
			["screen", () => alice.failureScreen(), { heading: NOT_OPENED, says: expect.stringMatching(/^Something went wrong\. Try again\./u) }],
			[
				"errors the server heard of",
				() => theServer.errorsHeard(),
				expect.arrayContaining(heard("The failure screen is broken", "The menu is broken")),
			],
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
