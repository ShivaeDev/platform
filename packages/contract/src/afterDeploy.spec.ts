import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { mayRead, notesApp, wrote } from "#test/notes/story.ts";

notesApp.it(
	"a page from before a deploy changes nothing with what the app no longer understands, shows an error in place of a changed answer, and its other views go on",
	[wrote("bob", "One"), wrote("alice", "Hers"), mayRead("bob", "alice")],
	function* ({ bobsOldPage, bob, theServer }) {
		yield* outcomes([
			["a view that stayed as it was", () => bobsOldPage.opens("my notes"), "One"],
			["a view that is gone", () => bobsOldPage.opens("a search"), 'died with Expected a query of this app\n  at ["queries"][0]'],
			[
				"a view that asks for a person in another way",
				() => bobsOldPage.opens("alice's notes"),
				'died with Missing key\n  at ["queries"][0]["payload"]["owner"]',
			],
			["a view whose answer has another shape", () => bobsOldPage.opens("my lists"), 'died with schema error: Expected array\n  at [0]["value"]'],
			["a command that is gone", () => bobsOldPage.sends("archive"), "died with <redacted>"],
			["a command that takes other fields", () => bobsOldPage.sends("write"), 'died with Missing key\n  at ["texts"]'],
			["saved", () => theServer.keepsNotes(), ["One", "Hers"]],
		]);

		yield* bob.edits(1, "One, changed");
		yield* bobsOldPage.untilShows("my notes", "One, changed");
	},
);
