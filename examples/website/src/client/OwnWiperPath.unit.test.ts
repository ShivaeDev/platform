import { DateTime } from "effect";
import { expect, it } from "vitest";
import { extendWiperPath, type OwnWiperPath } from "#client/OwnWiperPath.ts";
import { fullyWipedNoteIds, markPathsAsSent, pathsToSave } from "#client/pathsToSave.ts";
import { note } from "#client/test-support/note.ts";
import { addPathToNotes, groupPathsByNote } from "#client/wiperPathsByNote.ts";

const LINE = note();
const HIGHEST_STRENGTH = 3;

const X_FROM_LEFT_TO_RIGHT = [0, 20, 40, 60, 80, 100, 120, 140, 160, 180, 200];
const BACK_AND_FORTH = [...X_FROM_LEFT_TO_RIGHT, ...X_FROM_LEFT_TO_RIGHT.toReversed()];
const THREE_TIMES_BACK_AND_FORTH = [...BACK_AND_FORTH, ...BACK_AND_FORTH, ...BACK_AND_FORTH];

function wipe(xs: readonly number[], changes: Partial<Parameters<typeof extendWiperPath>[1]> = {}, earlierPaths: readonly OwnWiperPath[] = []) {
	const touch = {
		at: DateTime.makeUnsafe(200),
		letterCentresByNote: new Map(),
		sheet: LINE.sheet,
		size: 60,
		strength: 1,
		tool: "wiper",
		y: 0,
	} as const;
	return xs.reduce((paths, x) => extendWiperPath(paths, { ...touch, ...changes, x }, "this-window"), earlierPaths);
}

function wipedNoteIds(ownWiperPaths: readonly OwnWiperPath[]) {
	return fullyWipedNoteIds([LINE], ownWiperPaths, groupPathsByNote([LINE], ownWiperPaths));
}

function pathsOfFirstSave(ownWiperPaths: readonly OwnWiperPath[]) {
	return pathsToSave(ownWiperPaths, markPathsAsSent(ownWiperPaths, groupPathsByNote([LINE], ownWiperPaths)));
}

it("lets a wiper path wipe a line that was still being drawn when the path began, but no line that began after the path", () => {
	const pathsBegunWhileLineWasDrawn = wipe(X_FROM_LEFT_TO_RIGHT, { at: DateTime.makeUnsafe(500) });
	const pathsBegunBeforeLineBegan = wipe(X_FROM_LEFT_TO_RIGHT, { at: DateTime.makeUnsafe(50) });

	expect(groupPathsByNote([LINE], pathsBegunWhileLineWasDrawn).get(LINE.id)).toHaveLength(1);
	expect(groupPathsByNote([LINE], pathsBegunBeforeLineBegan).size).toBe(0);
});

it("replaces the shorter form of a path that has grown", () => {
	const pathsBefore = groupPathsByNote([LINE], wipe(X_FROM_LEFT_TO_RIGHT.slice(0, 3)));
	const grownPaths = wipe(X_FROM_LEFT_TO_RIGHT);

	expect(grownPaths.map((grownPath) => addPathToNotes(pathsBefore, [LINE], grownPath))).toStrictEqual([groupPathsByNote([LINE], grownPaths)]);
});

it("reports a line as fully wiped once the wiper went over all of it often enough", () => {
	expect(wipedNoteIds(wipe(BACK_AND_FORTH))).toStrictEqual([]);
	expect(wipedNoteIds(wipe(THREE_TIMES_BACK_AND_FORTH))).toStrictEqual([LINE.id]);
});

it("wipes a line fully in one pass at the highest strength, and never with the wet finger, whose tool is called smudge", () => {
	expect(wipedNoteIds(wipe(X_FROM_LEFT_TO_RIGHT, { strength: HIGHEST_STRENGTH }))).toStrictEqual([LINE.id]);
	expect(wipedNoteIds(wipe(THREE_TIMES_BACK_AND_FORTH, { strength: HIGHEST_STRENGTH, tool: "smudge" }))).toStrictEqual([]);
});

it("saves water drops that lie over no chalk, because they can be seen there, but no wiper path", () => {
	expect(pathsOfFirstSave(wipe(X_FROM_LEFT_TO_RIGHT, { tool: "drop", y: 900 }))).toMatchObject([{ tool: "drop" }]);
	expect(pathsOfFirstSave(wipe(X_FROM_LEFT_TO_RIGHT, { tool: "wiper", y: 900 }))).toStrictEqual([]);
});

it("saves a grown path again as a whole, and of each straight stretch added since the last save only its two ends", () => {
	const wiperPathsByNote = groupPathsByNote([LINE], wipe(X_FROM_LEFT_TO_RIGHT));
	const markedForFirstSave = markPathsAsSent(wipe(X_FROM_LEFT_TO_RIGHT.slice(0, 6)), wiperPathsByNote);
	const grownSinceFirstSave = wipe(X_FROM_LEFT_TO_RIGHT.slice(6), {}, markedForFirstSave);
	const markedForSecondSave = markPathsAsSent(grownSinceFirstSave, wiperPathsByNote);

	expect(pathsToSave(grownSinceFirstSave, markedForSecondSave).map(({ points }) => points)).toStrictEqual([
		[
			[0, 0],
			[100, 0],
			[200, 0],
		],
	]);
	expect(pathsToSave(markedForSecondSave, markPathsAsSent(markedForSecondSave, wiperPathsByNote))).toStrictEqual([]);
});
