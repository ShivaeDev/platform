import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { notesApp } from "#test/notes/story.ts";
import { appHas, has, isAdmin, note, opens, visits } from "#test/notes/traits.ts";

const notes = has("alice", note("Buy milk"), note("Call mum"));
const FAR_DOWN = 300;
const TOP = 0;
const OUTAGE = "Your notes are out of reach. Try again in a minute.";

notesApp.it(
	"the page she is on stays until the next one can show its note, and a page she turned away from does not open later",
	[notes, opens("alice", "/")],
	function* ({ alice, theServer }) {
		yield* theServer.holdsNext("read");
		yield* alice.follows("Buy milk");
		yield* outcomes([
			["opening", () => alice.region("Opening"), "Opening…"],
			["page", () => alice.page(), "Your notes"],
		]);

		yield* alice.follows("Your account");
		yield* theServer.letsGo("read");
		yield* outcomes([
			["opening", () => alice.region("Opening"), ""],
			["page", () => alice.page(), "Your account"],
		]);
	},
);

notesApp.it(
	"a page is read when her finger touches its link, so it is there when she lets go, and other links read nothing",
	[notes, opens("alice", "/")],
	function* ({ alice, theServer }) {
		expect(yield* theServer.timesAsked("read")).toBe(0);
		yield* alice.touches("Buy milk");
		yield* outcomes([
			["page", () => alice.page(), "Your notes"],
			["times the server read a note", () => theServer.timesAsked("read"), 1],
		]);

		yield* theServer.holdsNext("read");
		yield* alice.follows("Buy milk");
		yield* outcomes([
			["page", () => alice.page(), "Buy milk"],
			["times the server read a note", () => theServer.timesAsked("read"), 1],
		]);
	},
);

notesApp.it(
	"each page she goes to starts at its heading and names itself in the tab, from the one after sign-in on",
	[notes, visits("alice", "/account")],
	function* ({ alice }) {
		yield* alice.signsInOn("alice");
		expect(yield* alice.focus()).toBe("Your account");

		yield* alice.follows("All notes");
		yield* alice.follows("Buy milk");
		yield* outcomes([
			["focus", () => alice.focus(), "Buy milk"],
			["tab", () => alice.titleBar(), { title: "Note" }],
			["announced", () => alice.announced(), ""],
		]);
	},
);

notesApp.it(
	"alice goes to a page with a link of the menu, keeps the keyboard there, and her screen reader says which page it is",
	[notes, opens("alice", "/account")],
	function* ({ alice }) {
		expect(yield* alice.announced()).toBe("");

		yield* alice.followsByKeyboard("All notes");

		yield* outcomes([
			["focus", () => alice.focus(), "All notes"],
			["announced", () => alice.announced(), "Your notes"],
		]);
	},
);

notesApp.it(
	"a page whose heading comes with its notes gives her the keyboard there once it does",
	[notes, visits("alice", "/notebooks")],
	function* ({ alice, theServer }) {
		yield* theServer.holdsNext("list");
		yield* alice.signsInOn("alice");
		expect(yield* alice.focus()).not.toBe("Your notebooks");

		yield* theServer.letsGo("list");
		yield* outcomes([
			["focus", () => alice.focus(), "Your notebooks"],
			["announced", () => alice.announced(), ""],
		]);
	},
);

notesApp.it(
	"she opens such a page from the menu by keyboard, and her screen reader says its name once the heading is there",
	[notes, opens("alice", "/account")],
	function* ({ alice, theServer }) {
		yield* theServer.holdsNext("list");
		yield* alice.followsByKeyboard("Notebooks");
		expect(yield* alice.announced()).toBe("");

		yield* theServer.letsGo("list");
		yield* outcomes([
			["focus", () => alice.focus(), "Notebooks"],
			["announced", () => alice.announced(), "Your notebooks"],
		]);
	},
);

notesApp.it(
	"she goes on to a button while such a page loads, and its heading neither takes the keyboard from her nor speaks",
	[notes, opens("alice", "/account")],
	function* ({ alice, theServer }) {
		yield* theServer.holdsNext("list");
		yield* alice.follows("Notebooks");
		yield* alice.movesTo("Sign out");
		yield* theServer.letsGo("list");
		yield* outcomes([
			["page", () => alice.page(), "Your notebooks"],
			["focus", () => alice.focus(), "Sign out"],
			["announced", () => alice.announced(), ""],
		]);
	},
);

notesApp.it(
	"where the pages scroll in a box of the shell, each opens at its top, a search leaves its page where it is, and going back finds the place she left",
	[notes, appHas("pages in a box"), opens("alice", "/find?text=mum")],
	function* ({ alice }) {
		yield* alice.scrollsTo(FAR_DOWN);
		yield* alice.follows("Milk");
		expect(yield* alice.scrolledTo()).toBe(FAR_DOWN);

		yield* alice.follows("All notes");
		expect(yield* alice.scrolledTo()).toBe(TOP);

		yield* alice.goesBack();
		yield* outcomes([
			["address", () => alice.address(), "/find"],
			["scrolled to", () => alice.scrolledTo(), FAR_DOWN],
		]);
	},
);

notesApp.it(
	"the address of a note that is not hers, or of a page she lost the right to a moment ago, shows no page",
	[notes, isAdmin("bob"), opens("bob", "/notes/1")],
	function* ({ bob, theServer }) {
		expect(yield* bob.page()).toBe("There is no page here");

		yield* theServer.makesAdmin("bob", false);
		yield* bob.follows("Everybody's notes");
		yield* outcomes([
			["page", () => bob.page(), "There is no page here"],
			["times the server read them", () => theServer.timesAsked("everything"), 0],
		]);
	},
);

notesApp.it(
	"a search opens from its address, and what she found stays while the next search loads or fails",
	[notes, opens("alice", "/find?text=milk")],
	function* ({ alice, theServer }) {
		expect(yield* alice.list()).toStrictEqual(["Buy milk"]);

		yield* theServer.holdsNext("find");
		yield* alice.types("Find", "mum");
		expect(yield* alice.list()).toStrictEqual(["Buy milk"]);
		yield* theServer.letsGo("find");
		expect(yield* alice.list()).toStrictEqual(["Call mum"]);

		yield* theServer.stopsAnswering("find");
		yield* alice.types("Find", "rent");
		yield* outcomes([
			["found", () => alice.list(), ["Call mum"]],
			["notices", () => alice.noticesInFull(), [[OUTAGE, "Retry"]]],
		]);
	},
);

notesApp.it(
	"a signed link stays as it was written, and a search she picks on its page changes only that",
	[has("alice", note("Taxes 2012"), note("Buy milk")), opens("alice", "/find?text=2012&from=bob%20b&sig=a%2Fb")],
	function* ({ alice }) {
		yield* outcomes([
			["found", () => alice.list(), ["Taxes 2012"]],
			["address", () => alice.addressInFull(), "/find?text=2012&from=bob%20b&sig=a%2Fb"],
		]);

		yield* alice.follows("Milk");
		expect(yield* alice.addressInFull()).toBe("/find?text=milk&from=bob+b&sig=a%2Fb");
	},
);

notesApp.it(
	"deleting the note she has open brings her back to the list, also when the note is gone already, unless she has walked on",
	[has("alice", note("Buy milk"), note("Call mum"), note("Plan the party")), opens("alice", "/notes/1")],
	function* ({ alice, alicesPhone, theServer }) {
		yield* theServer.holdsNext("remove", "after it is stored");
		yield* alice.presses("Delete Buy milk");
		yield* theServer.letsGo("remove");
		yield* outcomes([
			["list", () => alice.list(), ["Call mum in Home", "Plan the party in Home"]],
			["notices", () => alice.notices(), ["Deleted Buy milk"]],
		]);

		yield* alice.follows("Call mum");
		yield* theServer.holdsNext("remove");
		yield* alice.presses("Delete Call mum");
		yield* alicesPhone.deletes(2);
		expect(yield* alice.notices()).toStrictEqual(["Deleted Buy milk", "This note is no longer here."]);
		yield* theServer.letsGo("remove");
		yield* outcomes([
			["page", () => alice.page(), "Your notes"],
			["notices", () => alice.notices(), ["Deleted Buy milk"]],
		]);

		yield* alice.follows("Plan the party");
		yield* theServer.holdsNext("remove");
		yield* alice.presses("Delete Plan the party");
		yield* alice.follows("Your account");
		yield* theServer.letsGo("remove");
		expect(yield* alice.page()).toBe("Your account");
	},
);
