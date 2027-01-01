import type { OwnWiperPath } from "#client/OwnWiperPath.ts";
import { isNearPath, simplifyPath } from "#client/pathMath.ts";
import { placeOnSheet } from "#client/placeOnSheet.ts";
import type { ShownWiperPath, WiperPathsByNote } from "#client/wiperPathsByNote.ts";
import type { PublicNote, WiperPath } from "#modules/chalk/shapes.ts";

type Note = typeof PublicNote.Type;

const WIPE_AMOUNT_TO_CLEAR_A_POINT = 4;
const WIPE_AMOUNT_OF_A_PATH_BY_STRENGTH = { 1: 1, 2: 2, 3: 4 };
const SIMPLIFY_TOLERANCE_BY_TOOL = { drop: 0, smudge: 0, wiper: 3 };

function keysOfUnsavedPaths(ownWiperPaths: readonly OwnWiperPath[], wiperPathsByNote: WiperPathsByNote) {
	const keysOfPathsOverNotes = new Set([...wiperPathsByNote.values()].flat().map(({ key }) => key));
	return new Set(
		ownWiperPaths
			.filter(({ points, sent }) => points.length > sent.rawPointCount)
			.filter(({ key, tool }) => {
				const isVisibleWithoutChalk = tool === "drop";
				return isVisibleWithoutChalk || keysOfPathsOverNotes.has(key);
			})
			.map(({ key }) => key),
	);
}

export function hasUnsavedPaths(ownWiperPaths: readonly OwnWiperPath[], wiperPathsByNote: WiperPathsByNote) {
	return keysOfUnsavedPaths(ownWiperPaths, wiperPathsByNote).size > 0;
}

// Only points that were not sent before are simplified, with a tolerance in thousandths of the sheet's width. The points that the server already has
// stay the same, so a path that others watch only grows at its end.
export function markPathsAsSent(ownWiperPaths: readonly OwnWiperPath[], wiperPathsByNote: WiperPathsByNote): readonly OwnWiperPath[] {
	const unsavedKeys = keysOfUnsavedPaths(ownWiperPaths, wiperPathsByNote);
	return ownWiperPaths.map((path) => {
		const { key, points, sent, tool } = path;
		if (!unsavedKeys.has(key)) {
			return path;
		}
		const lastSentIndex = Math.max(0, sent.rawPointCount - 1);
		const addedPoints = simplifyPath(points.slice(lastSentIndex), SIMPLIFY_TOLERANCE_BY_TOOL[tool]);
		const simplifiedPoints = sent.rawPointCount === 0 ? addedPoints : [...sent.simplifiedPoints, ...addedPoints.slice(1)];
		return { ...path, sent: { rawPointCount: points.length, simplifiedPoints } };
	});
}

export function pathsToSave(beforeMarking: readonly OwnWiperPath[], afterMarking: readonly OwnWiperPath[]): readonly (typeof WiperPath.Type)[] {
	const newlyMarkedPaths = afterMarking.filter((path, index) => path !== beforeMarking[index]);
	return newlyMarkedPaths.map(({ beganAt, key, sheet, sent, size, strength, tool }) => ({
		beganAt,
		key,
		points: sent.simplifiedPoints,
		sheet,
		size,
		strength,
		tool,
	}));
}

function letterCentresOfText({ id }: Note, ownWiperPaths: readonly OwnWiperPath[]) {
	return ownWiperPaths.find(({ letterCentresByNote }) => letterCentresByNote.has(id))?.letterCentresByNote.get(id);
}

function chalkPoints(note: Note, ownWiperPaths: readonly OwnWiperPath[]) {
	if (note.pieces === null) {
		return letterCentresOfText(note, ownWiperPaths);
	}
	const { x, y } = placeOnSheet(note);
	return note.pieces.flat().map(([offsetX, offsetY]) => [x + offsetX, y + offsetY] as const);
}

function isWipedAway(point: readonly [number, number], wiperPaths: readonly ShownWiperPath[]) {
	let wipeAmount = 0;
	return wiperPaths.some(({ points, size, strength }) => {
		wipeAmount += isNearPath(point, points, size / 2) ? WIPE_AMOUNT_OF_A_PATH_BY_STRENGTH[strength] : 0;
		return wipeAmount >= WIPE_AMOUNT_TO_CLEAR_A_POINT;
	});
}

// The ids of the notes whose chalk the wiper removed everywhere, so that the server can end them. Every visitor's wiper counts, but only a browser
// window that helped to wipe a note reports it. A wet finger ("smudge") and water ("drop") change chalk without removing it. A drawn line is checked
// at its points, a text at the centres of its letters, which this window measured as its wiper passed over them.
export function fullyWipedNoteIds(
	notes: readonly Note[],
	ownWiperPaths: readonly OwnWiperPath[],
	wiperPathsByNote: WiperPathsByNote,
): readonly number[] {
	const ownKeys = new Set(ownWiperPaths.map(({ key }) => key));
	return notes
		.filter(({ stage }) => stage === "live")
		.filter((note) => {
			const wiperPaths = (wiperPathsByNote.get(note.id) ?? []).filter(({ tool }) => tool === "wiper");
			const hasOwnPath = wiperPaths.some(({ key }) => ownKeys.has(key));
			return hasOwnPath && chalkPoints(note, ownWiperPaths)?.every((point) => isWipedAway(point, wiperPaths));
		})
		.map(({ id }) => id);
}
