import { expect } from "vitest";
import { notesStory } from "#test/notesStory.ts";

notesStory.it("a mouse that rests on a button brings its hint, and takes it away again", [], function* ({ hint, moves }) {
	yield* moves("to", "Share");
	expect(hint()).toStrictEqual(["Save the note first"]);
	yield* moves("from", "Share");
	expect(hint()).toStrictEqual([]);
});

notesStory.it("a finger brings no hint, because it would cover what the tap opens", [], function* ({ hint, moves }) {
	yield* moves("to", "Share", "touch");
	expect(hint()).toStrictEqual([]);
});

notesStory.it("a press on what is disabled says why, also to a finger", [], function* ({ hint, presses, text }) {
	yield* presses("Share");
	expect([hint(), text("h1")]).toStrictEqual([["Save the note first"], "Milk"]);
});
