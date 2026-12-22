import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { notesApp } from "#test/notes/story.ts";
import { has, note, opens } from "#test/notes/traits.ts";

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
	"deleting the note she has open brings her back to the list, also when the note is gone already",
	[notes, opens("alice", "/notes/1")],
	function* ({ alice, alicesPhone, theServer }) {
		yield* alice.presses("Delete Buy milk");
		yield* outcomes([
			["list", () => alice.list(), ["Call mum in Home"]],
			["notices", () => alice.notices(), ["Deleted Buy milk"]],
		]);

		yield* alice.follows("Call mum");
		yield* theServer.holdsNext("remove");
		yield* alice.presses("Delete Call mum");
		yield* alicesPhone.deletes(2);
		yield* theServer.letsGo("remove");

		yield* outcomes([
			["list", () => alice.list(), []],
			["notices", () => alice.notices(), ["Deleted Buy milk", "This note is no longer here."]],
		]);
	},
);
