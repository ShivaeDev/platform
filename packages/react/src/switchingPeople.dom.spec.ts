import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { notesApp } from "#test/notes/story.ts";
import { has, note, opens } from "#test/notes/traits.ts";

notesApp.it(
	"a page left open shows the notes of whoever signed in since, and nothing the person before had typed or been told",
	[has("alice", note("Buy milk"), note("Pay rent")), has("bob", note("Call mum")), opens("alice", "/")],
	function* ({ alice, bob }) {
		yield* alice.presses("Delete Pay rent");
		yield* alice.types("New note", "A present for bob");
		yield* outcomes([
			["notices for alice", () => alice.notices(), ["Deleted Pay rent"]],
			["title that alice typed", () => alice.field("New note"), "A present for bob"],
		]);
		yield* bob.takesOverTheBrowserOf("alice");

		yield* bob.comesBack();

		yield* outcomes([
			["list", () => bob.list(), ["Call mum in Home"]],
			["notices", () => bob.notices(), []],
			["title", () => bob.field("New note"), ""],
		]);
	},
);
