import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { notesApp, onlyInReact } from "#test/notes/story.ts";
import { has, note, opens } from "#test/notes/traits.ts";

notesApp.it(
	"a page left open shows the notes of whoever signed in since, and nothing the person before had typed",
	[has("alice", note("Buy milk")), has("bob", note("Call mum")), opens("alice", "/")],
	function* ({ alice, bob }) {
		yield* alice.types("New note", "A present for bob");
		yield* bob.takesOverTheBrowserOf("alice");

		yield* bob.comesBack();

		yield* outcomes([
			["list", () => bob.list(), ["Call mum in Home"]],
			["title", () => bob.field("New note"), ""],
		]);
	},
);

onlyInReact(
	"a notice for one person is gone once somebody else has signed in",
	[has("alice", note("Pay rent")), opens("alice", "/")],
	function* ({ alice, bob }) {
		yield* alice.presses("Delete Pay rent");
		expect(yield* alice.notices()).toStrictEqual(["Deleted Pay rent"]);
		yield* bob.takesOverTheBrowserOf("alice");

		yield* bob.comesBack();

		expect(yield* bob.notices()).toStrictEqual([]);
	},
);
