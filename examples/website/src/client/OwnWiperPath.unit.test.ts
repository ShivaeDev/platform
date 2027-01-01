import { DateTime } from "effect";
import { expect, it } from "vitest";
import { extendWiperPath, type OwnWiperPath } from "#client/OwnWiperPath.ts";
import { fullyWipedNoteIds, markPathsAsSent, pathsToSave } from "#client/pathsToSave.ts";
import { note } from "#client/test-support/note.ts";
import { addPathToNotes, groupPathsByNote } from "#client/wiperPathsByNote.ts";

const LINE_BEGAN_MS = 100;
const LINE_FINISHED_MS = 900;
const LINE = note({
	createdAt: DateTime.makeUnsafe(LINE_BEGAN_MS),
	liveAt: DateTime.makeUnsafe(LINE_FINISHED_MS),
	pieces: [
		[
			[0, 0],
			[100, 0],
			[200, 0],
		],
	],
	x: 0,
	y: 0,
});
const HIGHEST_STRENGTH = 3;
const WIPER_SIZE = 60;
const WINDOW_KEY = "this-window";
const NO_LETTER_CENTRES: OwnWiperPath["letterCentresByNote"] = new Map();

const X_FROM_LEFT_TO_RIGHT = [0, 20, 40, 60, 80, 100, 120, 140, 160, 180, 200];
const X_FROM_RIGHT_TO_LEFT = X_FROM_LEFT_TO_RIGHT.toReversed();
const BACK_AND_FORTH = [...X_FROM_LEFT_TO_RIGHT, ...X_FROM_RIGHT_TO_LEFT];
const THREE_TIMES_BACK_AND_FORTH = [...BACK_AND_FORTH, ...BACK_AND_FORTH, ...BACK_AND_FORTH];

interface WipeOptions extends Partial<Pick<OwnWiperPath, "strength" | "tool">> {
	readonly beganAtMs?: number;
	readonly y?: number;
}

function wipe(xs: readonly number[], { beganAtMs = 200, strength = 1, tool = "wiper", y = 0 }: WipeOptions = {}) {
	const at = DateTime.makeUnsafe(beganAtMs);
	return xs.reduce<readonly OwnWiperPath[]>(
		(paths, x) =>
			extendWiperPath(paths, { at, letterCentresByNote: NO_LETTER_CENTRES, sheet: LINE.sheet, size: WIPER_SIZE, strength, tool, x, y }, WINDOW_KEY),
		[],
	);
}

function wipedNoteIds(ownWiperPaths: readonly OwnWiperPath[]) {
	return fullyWipedNoteIds([LINE], ownWiperPaths, groupPathsByNote([LINE], ownWiperPaths));
}

function pathsOfFirstSave(ownWiperPaths: readonly OwnWiperPath[]) {
	return pathsToSave(ownWiperPaths, markPathsAsSent(ownWiperPaths, groupPathsByNote([LINE], ownWiperPaths)));
}

it("makes one path of a wipe in one direction, and starts another when the wiper comes back", () => {
	expect(wipe(X_FROM_LEFT_TO_RIGHT)).toHaveLength(1);
	expect(wipe(BACK_AND_FORTH).length).toBeGreaterThan(1);
});

it("lets a wiper path wipe a line that was still being drawn when the path began, but no line that began after the path", () => {
	const pathsBegunWhileLineWasDrawn = wipe(X_FROM_LEFT_TO_RIGHT, { beganAtMs: (LINE_BEGAN_MS + LINE_FINISHED_MS) / 2 });
	const pathsBegunBeforeLineBegan = wipe(X_FROM_LEFT_TO_RIGHT, { beganAtMs: LINE_BEGAN_MS - 50 });

	expect(groupPathsByNote([LINE], pathsBegunWhileLineWasDrawn).get(LINE.id)).toHaveLength(1);
	expect(groupPathsByNote([LINE], pathsBegunBeforeLineBegan).size).toBe(0);
});

it("keeps the same array of paths for a note that the wiper does not touch, so that the note is not drawn again", () => {
	const lowerLine = { ...LINE, id: 6, y: 900 };
	const notes = [LINE, lowerLine];
	const firstPaths = [...wipe(X_FROM_LEFT_TO_RIGHT), ...wipe(X_FROM_LEFT_TO_RIGHT, { y: lowerLine.y })];
	const before = groupPathsByNote(notes, firstPaths);
	const after = groupPathsByNote(notes, [...firstPaths, ...wipe(X_FROM_RIGHT_TO_LEFT, { y: lowerLine.y })], before);

	expect(after.get(LINE.id)).toBe(before.get(LINE.id));
	expect(after.get(lowerLine.id)).toHaveLength(2);
});

it("replaces the shorter form of a path that has grown", () => {
	const shorterPaths = wipe(X_FROM_LEFT_TO_RIGHT.slice(0, 3));
	const grownPaths = wipe(X_FROM_LEFT_TO_RIGHT);
	const before = groupPathsByNote([LINE], shorterPaths);

	expect(grownPaths).toHaveLength(1);
	for (const grownPath of grownPaths) {
		expect(addPathToNotes(before, [LINE], grownPath)).toStrictEqual(groupPathsByNote([LINE], grownPaths));
	}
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
	const besideTheLine = { y: 900 };

	expect(pathsOfFirstSave(wipe(X_FROM_LEFT_TO_RIGHT, { ...besideTheLine, tool: "drop" }))).toMatchObject([{ tool: "drop" }]);
	expect(pathsOfFirstSave(wipe(X_FROM_LEFT_TO_RIGHT, { ...besideTheLine, tool: "wiper" }))).toStrictEqual([]);
});

it("saves a grown path again as a whole, and of each straight stretch added since the last save only its two ends", () => {
	const fullPaths = wipe(X_FROM_LEFT_TO_RIGHT);
	const wiperPathsByNote = groupPathsByNote([LINE], fullPaths);
	const firstHalf = fullPaths.map((path) => ({ ...path, points: path.points.slice(0, Math.ceil(path.points.length / 2)) }));
	const markedForFirstSave = markPathsAsSent(firstHalf, wiperPathsByNote);
	const grownSinceFirstSave = markedForFirstSave.map((path, index) => ({ ...path, points: fullPaths[index]?.points ?? [] }));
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
