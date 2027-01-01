import type { OwnWiperPath } from "#client/OwnWiperPath.ts";
import { isNearPath, simplifyPath } from "#client/pathMath.ts";
import { placeOnSheet } from "#client/placeOnSheet.ts";
import type { ShownWiperPath, WiperPathsByNote } from "#client/wiperPathsByNote.ts";
import type { PublicNote, WiperPath } from "#modules/chalk/shapes.ts";

type Note = typeof PublicNote.Type;

const WIPE_AMOUNT_TO_CLEAR_A_POINT = 4;
const WIPE_AMOUNT_OF_A_PATH_BY_STRENGTH = { 1: 1, 2: 2, 3: 4 };
const SIMPLIFY_TOLERANCE_BY_TOOL = { drop: 0, smudge: 0, wiper: 3 };

function unsavedPaths(ownWiperPaths: readonly OwnWiperPath[], wiperPathsByNote: WiperPathsByNote) {
	const keysOfPathsOverNotes = new Set([...wiperPathsByNote.values()].flat().map(({ key }) => key));
	return ownWiperPaths.filter(({ key, points, sent, tool }) => {
		const isVisible = tool === "drop" || keysOfPathsOverNotes.has(key);
		return isVisible && points.length > sent.rawPointCount;
	});
}

export function hasUnsavedPaths(ownWiperPaths: readonly OwnWiperPath[], wiperPathsByNote: WiperPathsByNote) {
	return unsavedPaths(ownWiperPaths, wiperPathsByNote).length > 0;
}

// Only points that were not sent before are simplified, with a tolerance in thousandths of the sheet's width. The points that the server already has
// stay the same, so a path that others watch only grows at its end.
export function markPathsAsSent(ownWiperPaths: readonly OwnWiperPath[], wiperPathsByNote: WiperPathsByNote): readonly OwnWiperPath[] {
	const unsaved = new Set(unsavedPaths(ownWiperPaths, wiperPathsByNote));
	return ownWiperPaths.map((path) => {
		if (!unsaved.has(path)) {
			return path;
		}
		const { points, sent, tool } = path;
		const lastSentIndex = Math.max(0, sent.rawPointCount - 1);
		const addedPoints = simplifyPath(points.slice(lastSentIndex), SIMPLIFY_TOLERANCE_BY_TOOL[tool]);
		return { ...path, sent: { rawPointCount: points.length, simplifiedPoints: [...sent.simplifiedPoints.slice(0, -1), ...addedPoints] } };
	});
}

export function pathsToSave(beforeMarking: readonly OwnWiperPath[], afterMarking: readonly OwnWiperPath[]): readonly (typeof WiperPath.Type)[] {
	const newlyMarkedPaths = afterMarking.filter((path, index) => path !== beforeMarking[index]);
	return newlyMarkedPaths.map((path) => ({ ...path, points: path.sent.simplifiedPoints }));
}

function chalkPoints(note: Note, ownWiperPaths: readonly OwnWiperPath[]) {
	if (note.pieces === null) {
		return ownWiperPaths.find((path) => path.letterCentresByNote.has(note.id))?.letterCentresByNote.get(note.id);
	}
	const { x, y } = placeOnSheet(note);
	return note.pieces.flat().map(([offsetX, offsetY]) => [x + offsetX, y + offsetY] as const);
}

function isWipedAway(point: readonly [number, number], wiperPaths: readonly ShownWiperPath[]) {
	const pathsOverPoint = wiperPaths.filter(({ points, size }) => isNearPath(point, points, size / 2));
	const wipeAmount = pathsOverPoint.reduce((sum, { strength }) => sum + WIPE_AMOUNT_OF_A_PATH_BY_STRENGTH[strength], 0);
	return wipeAmount >= WIPE_AMOUNT_TO_CLEAR_A_POINT;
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
