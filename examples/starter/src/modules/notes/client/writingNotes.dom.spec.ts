import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { notesScreen } from "#modules/notes/test-support/screen.ts";

notesScreen.it(
	"a note alice adds stands in her list at once, and its words are counted when the worker has run",
	[],
	function* ({ addsNote, savedNotes, settle, workerCountsWords }) {
		yield* settle();
		expect(yield* savedNotes()).toStrictEqual([]);

		yield* addsNote("Buy oat milk");
		expect(yield* savedNotes()).toStrictEqual(["Buy oat milk: Counting words…"]);
		yield* workerCountsWords();

		expect(yield* savedNotes()).toStrictEqual(["Buy oat milk: 3 words"]);
	},
);

notesScreen.it(
	"alice renames a note, and her list shows the new title",
	[],
	function* ({ addsNote, click, enter, opensNote, savedNotes, savesNote, settle }) {
		yield* settle();
		yield* addsNote("Buy milk");
		yield* opensNote("Buy milk");

		yield* enter({ label: "Title" }, "Buy oat milk");
		yield* savesNote();
		yield* click({ name: "Back", role: "link" });
		yield* settle();

		expect(yield* savedNotes()).toStrictEqual(["Buy oat milk: Counting words…"]);
	},
);

notesScreen.it("alice deletes a note and is back at her list without it", [], function* ({ addsNote, click, opensNote, route, savedNotes, settle }) {
	yield* settle();
	yield* addsNote("Buy milk");
	yield* addsNote("Call the dentist");
	yield* opensNote("Buy milk");

	yield* click({ name: "Delete note", role: "button" });
	yield* settle();
	yield* click({ name: "Delete", role: "button" });
	yield* settle();

	yield* outcomes([
		["address", route, "/notes"],
		["saved notes", savedNotes, ["Call the dentist: Counting words…"]],
	]);
});
