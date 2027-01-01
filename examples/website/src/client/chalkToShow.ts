import { type BoardData, finishedOwnNoteIds, hideUnfinishedOwnLines, isOwnNote, notesWithSavedPieces } from "#client/BoardData.ts";
import { isFromAnotherWindow } from "#client/isFromAnotherWindow.ts";
import type { BoardChalk } from "#client/sheetRenderer.ts";
import type { State } from "#client/state.ts";

type Model = typeof State.Type;

// The replay shows the chalk of the past 24 hours again. `isFresh` makes each note appear as if it were being written. The canvas animates a wiper
// path only if it was saved after `openedAtMs`, so infinity means that none is.
function replayedChalk(frame: Model["replayFrame"]): BoardChalk<never> {
	const { notes, wiperPathsByNote, wiperPaths } = frame ?? { notes: [], wiperPaths: [], wiperPathsByNote: new Map() };
	return { isFresh: () => true, isReplay: true, notes, openedAtMs: Number.POSITIVE_INFINITY, wiperPaths, wiperPathsByNote };
}

function liveChalk<M>(model: Model, boardData: BoardData, notes: BoardChalk<M>["notes"], onWipe: BoardChalk<M>["onWipe"]): BoardChalk<M> {
	const { newestNoteIdAtOpen, openedAtMs, ownNoteKeys, ownWiperPaths, wiperPathsByNote } = model;
	const isOwn = isOwnNote(ownNoteKeys);
	const pathsFromOthers = boardData.wiperPaths.filter(isFromAnotherWindow(openedAtMs));
	return {
		isFresh: (note) => newestNoteIdAtOpen !== null && note.id > newestNoteIdAtOpen && !isOwn(note),
		newWiperPaths: pathsFromOthers.filter(({ savedAt }) => savedAt.epochMilliseconds > openedAtMs),
		notes: hideUnfinishedOwnLines(notes, ownNoteKeys),
		onWipe,
		openedAtMs,
		wiperPaths: [...pathsFromOthers, ...ownWiperPaths],
		wiperPathsByNote,
	};
}

// Everything that is drawn on the chalkboard, live or from the replay. A note is a text or a drawn line, and a wiper path is one stroke of an eraser.
// `wiperPaths` has all wiper paths, which the canvas takes out of the drawn lines, and `wiperPathsByNote` has them by the note they cross, for the
// letters of texts. `newWiperPaths` are those that others made while the page is open: each shows its visitor's creature at work. `onWipe` makes the
// message for a click on a note with the wiper. `finishedOwnNoteIds` are this window's finished lines: their saved copies are shown, so the drawing
// layer stops showing its own.
export function chalkToShow<M>(model: Model, boardData: BoardData, onWipe: BoardChalk<M>["onWipe"]) {
	const notes = notesWithSavedPieces(boardData);
	return {
		chalk: model.isReplaying ? replayedChalk(model.replayFrame) : liveChalk(model, boardData, notes, onWipe),
		finishedOwnNoteIds: finishedOwnNoteIds(notes, model.ownNoteKeys),
	};
}
