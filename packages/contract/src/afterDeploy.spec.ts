import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { notesApp, wrote } from "#test/notes/story.ts";

notesApp.it(
	"a page from before a deploy changes nothing with what the app no longer understands, shows an error in place of a changed answer, and its other views go on",
	[wrote("bob", "One"), wrote("alice", "Hers")],
	function* ({ bobsOldPage, bob, theServer }) {
		yield* outcomes([
			["a view that stayed as it was", () => bobsOldPage.opens("my notes"), "One"],
			["a view that is gone", () => bobsOldPage.opens("a search"), "an error"],
			["a view that asks for a person in another way", () => bobsOldPage.opens("alice's notes"), "an error"],
			["a view whose answer has another shape", () => bobsOldPage.opens("my lists"), "an error"],
			["a command that is gone", () => bobsOldPage.sends("archive"), "an error"],
			["a command that takes other fields", () => bobsOldPage.sends("write"), "an error"],
			["saved", () => theServer.keepsNotes(), ["One", "Hers"]],
		]);

		yield* bob.edits(1, "One, changed");
		yield* bobsOldPage.untilShows("my notes", "One, changed");
	},
);
