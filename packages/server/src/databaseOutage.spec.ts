import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { notesApp } from "#test/notes-app/story.ts";
import { signedIn, throughProxy, wrote } from "#test/notes-app/traits.ts";

notesApp.it(
	"a note that cannot be saved and a database that cannot be reached are told to alice in the app's own words, on a page and for a hand-written contract as for a defined module",
	[signedIn("alice"), wrote("alice", "Buy milk"), throughProxy],
	function* ({ databaseGoesAway, downloads, ended, reads, watches, writes }) {
		const unsaved = yield* writes("alice", "Pack", "trip ".repeat(1600));
		expect(yield* downloads("alice")).toBe("Buy milk");
		yield* databaseGoesAway();
		yield* watches("alice", "journal");

		const unavailable = "failed with service unavailable: Your notes are out of reach. Try again in a minute.";
		yield* outcomes([
			["a note that cannot be saved", unsaved, "failed with internal server error: Your notes are safe. Please try that again."],
			["her theme", () => reads("alice", "theme"), unavailable],
			["her journal", () => reads("alice", "journal"), unavailable],
			["a download of her notes", () => downloads("alice"), unavailable],
			["her open journal", () => ended("alice", "journal"), [unavailable]],
		]);
	},
);
