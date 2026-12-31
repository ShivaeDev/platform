import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { notesApp } from "#test/notes-app/story.ts";
import { signedIn } from "#test/notes-app/traits.ts";

notesApp.it(
	"alice's page shows who else has the app open, and that bob has left, however many lists his page showed",
	[signedIn("alice", "bob")],
	function* ({ closes, shown, watches }) {
		yield* watches("alice", "people here");
		yield* watches("bob", "notes");
		yield* watches("bob", "theme");
		yield* watches("a visitor", "people here");
		yield* closes("bob");

		yield* outcomes([
			["alice", () => shown("alice", "people here"), ["alice", "alice, bob", "a visitor, alice, bob", "a visitor, alice"]],
			["the visitor", () => shown("a visitor", "people here"), ["a visitor, alice, bob", "a visitor, alice"]],
		]);
	},
);

notesApp.it("the app counts what it asks its database", [signedIn("alice")], function* ({ reads }) {
	const before = Number(yield* reads("alice", "statements"));

	yield* reads("alice", "theme");

	expect(Number(yield* reads("alice", "statements"))).toBe(before + 1);
});
