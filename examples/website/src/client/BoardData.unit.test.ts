import { DateTime } from "effect";
import { expect, it } from "vitest";
import { finishedOwnNoteIds, hideUnfinishedOwnLines, notesWithSavedPieces } from "#client/BoardData.ts";
import { note } from "#client/test-support/note.ts";

const NOTE_ID = 5;
const BEGAN_AT = 7000;
const PIECES = [
	[
		[0, 0],
		[10, 0],
	],
] as const;

// A drawn line is a note whose stage is "drawing" until it is finished, and then "live". The window that draws it knows it by a key: the time at
// which it began, and later the id that the server gave it.
const unfinishedNote = note({ createdAt: DateTime.makeUnsafe(BEGAN_AT), id: NOTE_ID, liveAt: null, pieces: null, stage: "drawing" });
const unfinishedNotes = notesWithSavedPieces({
	lines: [{ noteId: NOTE_ID, pieces: PIECES, sweptPieces: 0, updatedAt: DateTime.makeUnsafe(0) }],
	notes: [unfinishedNote],
});
const finishedNotes = unfinishedNotes.map((drawnNote) => ({ ...drawnNote, stage: "live" as const }));

it("gives a line that is still being drawn the pieces that are saved so far", () => {
	expect(unfinishedNotes).toStrictEqual([{ ...unfinishedNote, pieces: PIECES, sweptPieces: 0 }]);
});

it("hides the saved copy of this window's own line until the line is finished", () => {
	expect(hideUnfinishedOwnLines(unfinishedNotes, [NOTE_ID])).toStrictEqual([]);
	expect(hideUnfinishedOwnLines(unfinishedNotes, [])).toStrictEqual(unfinishedNotes);
	expect(hideUnfinishedOwnLines(finishedNotes, [NOTE_ID])).toStrictEqual(finishedNotes);
});

it("recognises this window's own line by the time it began, before its id is known", () => {
	expect(hideUnfinishedOwnLines(unfinishedNotes, [BEGAN_AT])).toStrictEqual([]);
});

it("lists this window's own line once it is finished", () => {
	expect(finishedOwnNoteIds(unfinishedNotes, [NOTE_ID])).toStrictEqual([]);
	expect(finishedOwnNoteIds(finishedNotes, [])).toStrictEqual([]);
	expect(finishedOwnNoteIds(finishedNotes, [NOTE_ID])).toStrictEqual([NOTE_ID]);
});
