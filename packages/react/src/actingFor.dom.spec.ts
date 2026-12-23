import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { notesApp } from "#test/notes/story.ts";
import { coaches, has, note, opens } from "#test/notes/traits.ts";

const coached = [has("bob", note("Run 5 km")), has("carol", note("Swim")), coaches("alice", "bob", "carol")];

notesApp.it(
	"in bob's diary his coach alice reads and writes what is his, inside it carol's what is hers, and everywhere else only her own",
	[has("alice", note("Buy milk")), ...coached, opens("bob", "/diary"), opens("alice", "/clients/bob")],
	function* ({ alice, bob }) {
		yield* outcomes([
			["bob's diary", () => alice.region("Diary"), "Run 5 km"],
			["carol's, opened inside it", () => alice.region("Carol's diary"), "Swim"],
			["her own beside it", () => alice.region("Beside your own"), "Buy milk"],
			["who is signed in, asked inside it", () => alice.region("Signed in as"), "alice"],
		]);

		yield* alice.types("New entry", "Rest a day");
		yield* alice.presses("Write it down");

		yield* outcomes([
			["bob's diary, seen by bob", () => bob.region("Diary"), "Run 5 km, Rest a day"],
			["bob's diary, seen by alice", () => alice.region("Diary"), "Run 5 km, Rest a day"],
			["carol's, opened inside it", () => alice.region("Carol's diary"), "Swim"],
			["her own beside it", () => alice.region("Beside your own"), "Buy milk"],
		]);

		yield* alice.follows("Your diary");
		yield* alice.types("New entry", "Call mum");
		yield* alice.presses("Write it down");

		yield* outcomes([
			["her own diary", () => alice.region("Diary"), "Buy milk, Call mum"],
			["bob's diary, seen by bob", () => bob.region("Diary"), "Run 5 km, Rest a day"],
		]);
	},
);

notesApp.it(
	"when alice picks bob instead of carol, nothing of carol's stands under his name, not even for one render, nor what alice began to write for her",
	[...coached, opens("alice", "/clients/carol")],
	function* ({ alice }) {
		yield* alice.types("New entry", "Rest a day");

		yield* alice.presses("Look at bob");

		yield* outcomes([
			["everything shown as carol's", () => alice.diaryShownFor("carol"), ["Loading…", "Swim"]],
			["everything shown as bob's", () => alice.diaryShownFor("bob"), ["Loading…", "Run 5 km"]],
			["new entry for bob", () => alice.field("New entry"), ""],
		]);
	},
);
