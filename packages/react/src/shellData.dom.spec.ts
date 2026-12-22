import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { notesApp } from "#test/notes/story.ts";
import { appHas, has, note, opens, pagesFailWith, visits } from "#test/notes/traits.ts";

const menuCounts = notesApp.traits(appHas("note count in the menu"), has("alice", note("Buy milk")));
const OUTAGE = "Your notes are out of reach. Try again in a minute.";
const SECOND_HOST =
	"A NoticeHost is mounted inside another NoticeHost; an app mounts one, as SessionApp's notices, which covers every page, so remove the one in the shell.";

notesApp.it(
	"a page waits for the menu's own data, so both are there together",
	[menuCounts, opens("alice", "/account")],
	function* ({ alice, theServer }) {
		yield* theServer.holdsNext("list");
		yield* alice.reloads();
		expect(yield* alice.text()).toBe("All notesNotebooksYour accountSign outOpening…");

		yield* theServer.letsGo("list");
		yield* outcomes([
			["count", () => alice.region("Note count"), "1 notes"],
			["page", () => alice.page(), "Your account"],
		]);
	},
);

notesApp.it(
	"when the menu's data does not load she sees why instead of half an app, and Retry brings both",
	[menuCounts, pagesFailWith(OUTAGE), opens("alice", "/account")],
	function* ({ alice, theServer }) {
		yield* theServer.stopsAnswering("list");
		yield* alice.reloads();
		yield* outcomes([
			["menu", () => alice.links(), []],
			["screen", () => alice.failureScreen(), { says: `${OUTAGE} Retry` }],
		]);

		yield* theServer.answersAgain();
		yield* alice.presses("Retry");
		yield* outcomes([
			["count", () => alice.region("Note count"), "1 notes"],
			["page", () => alice.page(), "Your account"],
		]);
	},
);

notesApp.it(
	"two parts of the app that show the same notes share one read of them",
	[menuCounts, opens("alice", "/account")],
	function* ({ alice, alicesPhone, theServer }) {
		yield* alicesPhone.adds("Pay rent");

		yield* outcomes([
			["menu", () => alice.region("Note count"), "2 notes"],
			["account", () => alice.region("Written"), "You wrote 2 notes"],
			["times the server read them", () => theServer.timesAsked("list"), 2],
		]);
	},
);

notesApp.it("an address nobody knows keeps the menu with its data", [menuCounts, opens("alice", "/nowhere")], function* ({ alice }) {
	yield* outcomes([
		["count", () => alice.region("Note count"), "1 notes"],
		["page", () => alice.page(), "There is no page here"],
	]);
});

notesApp.it("a visitor's page does not wait for the data of a menu it has not", [menuCounts, visits("alice", "/help")], function* ({ alice }) {
	expect(yield* alice.page()).toBe("How it works");
});

notesApp.it(
	"a second notice host in the menu tells the developer where the one host goes",
	[appHas("notice host in the shell"), pagesFailWith(SECOND_HOST), opens("alice", "/")],
	function* ({ theServer }) {
		expect(yield* theServer.errorsHeard()).toMatchObject([{ message: SECOND_HOST }]);
	},
);
