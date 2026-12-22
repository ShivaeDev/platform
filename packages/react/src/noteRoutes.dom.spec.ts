import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { notesApp } from "#test/notes/story.ts";
import { has, isAdmin, note, opens } from "#test/notes/traits.ts";

const notes = has("alice", note("Buy milk"), note("Call mum"));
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
			["screen", () => alice.failureScreen(), { heading: "Find a note", says: `${OUTAGE} Retry` }],
		]);
	},
);

notesApp.it(
	"deleting the note she has open brings her back to the list, also when the note is gone already, unless she has walked on",
	[has("alice", note("Buy milk"), note("Call mum"), note("Plan the party")), opens("alice", "/notes/1")],
	function* ({ alice, alicesPhone, theServer }) {
		yield* alice.presses("Delete Buy milk");
		yield* outcomes([
			["list", () => alice.list(), ["Call mum in Home", "Plan the party in Home"]],
			["notices", () => alice.notices(), ["Deleted Buy milk"]],
		]);

		yield* alice.follows("Call mum");
		yield* theServer.holdsNext("remove");
		yield* alice.presses("Delete Call mum");
		yield* alicesPhone.deletes(2);
		yield* theServer.letsGo("remove");

		yield* outcomes([
			["page", () => alice.page(), "Your notes"],
			["notices", () => alice.notices(), ["Deleted Buy milk", "This note is no longer here."]],
		]);

		yield* alice.follows("Plan the party");
		yield* theServer.holdsNext("remove");
		yield* alice.presses("Delete Plan the party");
		yield* alice.follows("Your account");
		yield* theServer.letsGo("remove");
		expect(yield* alice.page()).toBe("Your account");
	},
);
