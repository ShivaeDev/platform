import { Array as Arr, type DateTime, Equivalence, Function } from "effect";
import { type Box, boundingBox, placeOnSheet } from "#client/placeOnSheet.ts";
import type { PublicNote, WiperPath } from "#modules/chalk/shapes.ts";

type Note = typeof PublicNote.Type;

// A wiper path of this window has no `savedAt`, because it is shown before the server has all of it.
export type ShownWiperPath = typeof WiperPath.Type & { readonly savedAt?: DateTime.Utc };
export type WiperPathsByNote = ReadonlyMap<number, readonly ShownWiperPath[]>;

const hasSamePaths = Arr.makeEquivalence(Equivalence.strictEqual<ShownWiperPath>());

const boxOfNote = Function.memoize((note: Note) => placeOnSheet(note).box);
const boxOfPoints = Function.memoize(boundingBox);

function isOverlapping(box: Box, other: Box, margin: number) {
	return (
		other.left - margin <= box.left + box.width
		&& other.left + other.width + margin >= box.left
		&& other.top - margin <= box.top + box.height
		&& other.top + other.height + margin >= box.top
	);
}

function isPathOverNote(path: ShownWiperPath, note: Note) {
	const hasChalk = note.pieces !== null || note.text !== null;
	if (!hasChalk || path.sheet !== note.sheet || path.beganAt.epochMilliseconds < note.createdAt.epochMilliseconds) {
		return false;
	}
	return isOverlapping(boxOfNote(note), boxOfPoints(path.points), path.size / 2);
}

// Finds the wiper paths that lie over each note and began after it. A note whose paths did not change keeps its list from `previous`, so that it is
// not drawn again. While the wiper moves only its newest path changes, and `addPathToNotes` adds just that one.
export function groupPathsByNote(
	notes: readonly Note[],
	wiperPaths: readonly ShownWiperPath[],
	previous: WiperPathsByNote = new Map(),
): WiperPathsByNote {
	const pathsByNote = new Map<number, readonly ShownWiperPath[]>();
	for (const note of notes) {
		const paths = wiperPaths.filter((path) => isPathOverNote(path, note));
		const previousPaths = previous.get(note.id);
		if (paths.length > 0) {
			pathsByNote.set(note.id, previousPaths !== undefined && hasSamePaths(paths, previousPaths) ? previousPaths : paths);
		}
	}
	return pathsByNote;
}

export function addPathToNotes(previous: WiperPathsByNote, notes: readonly Note[], newestPath: ShownWiperPath): WiperPathsByNote {
	const pathsByNote = new Map(previous);
	for (const { id } of notes.filter((note) => isPathOverNote(newestPath, note))) {
		const otherPaths = (previous.get(id) ?? []).filter(({ key }) => key !== newestPath.key);
		pathsByNote.set(id, [...otherPaths, newestPath]);
	}
	return pathsByNote;
}
