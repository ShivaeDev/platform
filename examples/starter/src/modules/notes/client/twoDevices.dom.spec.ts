import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { notesScreen } from "#modules/notes/test-support/screen.ts";

notesScreen.it(
	"a note alice adds on her phone appears in the list open on her laptop, and bob's new note does not",
	[],
	function* ({ bobsNotes, notesOnHerPhone, savedNotes, settle, sync }) {
		yield* settle();
		expect(yield* savedNotes()).toStrictEqual([]);

		yield* bobsNotes.create("Bob's note");
		yield* notesOnHerPhone.create("Buy milk");
		yield* sync();

		expect(yield* savedNotes()).toStrictEqual(["Buy milk: 2 words"]);
	},
);

notesScreen.it(
	"when alice's note changes on her phone while she renames it on her laptop, her draft stays, and her title is saved once she keeps it",
	[],
	function* ({ appCountsWords, click, enter, notesOnHerPhone, notices, opensNote, savesNote, settle, sync, value }) {
		yield* settle();
		const note = yield* notesOnHerPhone.create("Buy milk");
		yield* sync();
		yield* opensNote("Buy milk");
		yield* enter({ label: "Title" }, "Buy oat milk");
		yield* notesOnHerPhone.edit(note, "Buy soy milk");
		yield* sync();

		expect(value({ label: "Title" })).toBe("Buy oat milk");
		yield* click({ name: "Keep mine", role: "button" });
		yield* savesNote();
		yield* appCountsWords();

		yield* outcomes([
			["notices", notices, []],
			["the note on her phone", () => notesOnHerPhone.open(note), { ...note, title: "Buy oat milk", version: note.version + 4, wordCount: 3 }],
		]);
	},
);
