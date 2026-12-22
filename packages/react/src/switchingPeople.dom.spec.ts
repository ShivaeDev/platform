import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { notesApp } from "#test/notes/story.ts";
import { has, note, opens } from "#test/notes/traits.ts";

const bothHaveNotes = notesApp.traits(has("alice", note("Buy milk"), note("Pay rent")), has("bob", note("Call mum")), opens("alice", "/"));

notesApp.it(
	"a page left open shows the notes of whoever signed in since, and nothing the person before had typed or been told",
	[bothHaveNotes],
	function* ({ alice, bob }) {
		yield* alice.presses("Delete Pay rent");
		yield* alice.types("New note", "A present for bob");
		yield* bob.takesOverTheBrowserOf("alice");

		yield* bob.comesBack();

		yield* outcomes([
			["list", () => bob.list(), ["Call mum in Home"]],
			["notices", () => bob.notices(), []],
			["title", () => bob.field("New note"), ""],
		]);
	},
);

notesApp.it(
	"what the server answers to the person before shows nothing to the one who has signed in since",
	[bothHaveNotes],
	function* ({ alice, bob, theServer }) {
		yield* theServer.holdsNext("remove", "after it is stored");
		yield* alice.presses("Delete Pay rent");
		yield* bob.takesOverTheBrowserOf("alice");
		yield* bob.comesBack();

		yield* theServer.letsGo("remove");

		yield* outcomes([
			["list", () => bob.list(), ["Call mum in Home"]],
			["notices", () => bob.notices(), []],
		]);
	},
);
