import { expect } from "vitest";
import { notesStory } from "#test/notesStory.ts";

notesStory.it("a mouse that rests on a button brings its hint, and takes it away again", [], function* ({ hint, moves }) {
	yield* moves("to", "Share");
	expect(hint()).toStrictEqual(["Not yetSave the note first"]);
	yield* moves("from", "Share");
	expect(hint()).toStrictEqual([]);
});

notesStory.it("a finger brings no hint, because it would cover what the tap opens", [], function* ({ hint, moves }) {
	yield* moves("to", "Share", "touch");
	expect(hint()).toStrictEqual([]);
});

notesStory.it(
	"a screen reader always hears a hint, and on the screen it gives way to the menu of its button",
	[],
	function* ({ describes, hint, moves, open, presses }) {
		expect(describes("More")).toBe("Rename, pin or delete");
		yield* moves("to", "More");
		expect(hint()).toStrictEqual(["Rename, pin or delete"]);
		yield* presses("More");
		expect([hint(), open()]).toStrictEqual([[], [["menu", "More", ""]]]);
	},
);
