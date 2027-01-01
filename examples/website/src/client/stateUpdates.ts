import { DateTime } from "effect";
import { type BoardData, findNewestSave, notesWithSavedPieces } from "#client/BoardData.ts";
import { isFromAnotherWindow } from "#client/isFromAnotherWindow.ts";
import { extendWiperPath, keepOnlySavedPaths, liftWiper } from "#client/OwnWiperPath.ts";
import type { State } from "#client/state.ts";
import { updateRateLimit } from "#client/tokenBucket.ts";
import { isWipingTool, toolWidth } from "#client/tools/toolbox.ts";
import type { WiperTouch } from "#client/trackWiperPointer.ts";
import { addPathToNotes, groupPathsByNote } from "#client/wiperPathsByNote.ts";
import { COLOURS } from "#modules/chalk/shapes.ts";

// How the page's state changes when the server answers, when the visitor moves an eraser over the chalk, and when a save used up their rate limit.
// Each function takes the state and returns the next one. A wiper path is one stroke of an eraser, and the page keeps for each note, a text or a drawn
// line, which paths cross it, so that only those are worked out again.
const BRIGHT_COLOURS = COLOURS.filter((colour) => colour !== "white");

export function pickRandomColour({ hand, ...state }: typeof State.Type, browserTime: number): typeof State.Type {
	return { ...state, hand: { ...hand, colour: BRIGHT_COLOURS[browserTime % BRIGHT_COLOURS.length] ?? "yellow" } };
}

export function needsServerClock({ newestNoteIdAtOpen, openedAtMs }: typeof State.Type) {
	return newestNoteIdAtOpen !== null && openedAtMs === 0;
}

export function syncServerClock(state: typeof State.Type, { answerStats }: BoardData, browserTime: number): typeof State.Type {
	if (!needsServerClock(state)) {
		return state;
	}
	const openedAtMs = Math.max(...answerStats.map(({ answeredAtMs }) => answeredAtMs));
	return { ...state, openedAtMs, serverClockOffsetMs: openedAtMs - browserTime };
}

function updateWiperPathsByNote(state: typeof State.Type, boardData: BoardData): typeof State.Type {
	const { openedAtMs, ownWiperPaths, wiperPathsByNote } = state;
	const pathsFromOthers = boardData.wiperPaths.filter(isFromAnotherWindow(openedAtMs)).toReversed();
	const wiperPaths = [...pathsFromOthers, ...ownWiperPaths];
	return { ...state, wiperPathsByNote: groupPathsByNote(notesWithSavedPieces(boardData), wiperPaths, wiperPathsByNote) };
}

export function applyWiperTouch(state: typeof State.Type, boardData: BoardData, touch: WiperTouch | undefined): typeof State.Type {
	const { serverClockOffsetMs, hand, openedAtMs, ownWiperPaths, wiperPathsByNote } = state;
	const { strength, tool } = hand;
	if (touch === undefined || !isWipingTool(tool)) {
		return { ...state, ownWiperPaths: liftWiper(ownWiperPaths) };
	}
	const serverTime = DateTime.add(touch.at, { milliseconds: serverClockOffsetMs });
	const size = tool === "wiper" ? touch.size : toolWidth(tool, strength);
	const windowId = `${openedAtMs}`;
	const extendedPaths = extendWiperPath(ownWiperPaths, { ...touch, at: serverTime, size, strength, tool }, windowId);
	const newestPath = extendedPaths.at(-1);
	const hasPathGrown = newestPath !== ownWiperPaths.at(-1);
	if (newestPath === undefined || !hasPathGrown) {
		return state;
	}
	return {
		...state,
		ownWiperPaths: extendedPaths,
		wiperPathsByNote: addPathToNotes(wiperPathsByNote, notesWithSavedPieces(boardData), newestPath),
	};
}

// Once the rate limit is used up nothing can be saved, so this window's wiper paths are cut back to what the server has of them.
export function applySavesLeft(state: typeof State.Type, boardData: BoardData, savesLeft: number): typeof State.Type {
	const updated = { ...state, rateLimit: updateRateLimit(state.rateLimit, savesLeft) };
	return savesLeft > 0 ? updated : updateWiperPathsByNote({ ...updated, ownWiperPaths: keepOnlySavedPaths(state.ownWiperPaths) }, boardData);
}

export function applyBoardData(state: typeof State.Type, boardData: BoardData): typeof State.Type {
	const { lastSaveDelayMs, newestNoteIdAtOpen, newestSaveAtMs } = state;
	if (newestNoteIdAtOpen === null && !boardData.hasLoaded) {
		return state;
	}
	const newestSave = findNewestSave(boardData);
	const isNewSave = newestSaveAtMs !== null && newestSave.newestSaveAtMs > newestSaveAtMs;
	return {
		...updateWiperPathsByNote(state, boardData),
		lastSaveDelayMs: isNewSave ? Math.max(1, newestSave.answeredAtMs - newestSave.newestSaveAtMs) : lastSaveDelayMs,
		newestNoteIdAtOpen: newestNoteIdAtOpen ?? Math.max(0, ...boardData.notes.map(({ id }) => id)),
		newestSaveAtMs: Math.max(newestSave.newestSaveAtMs, newestSaveAtMs ?? 0),
	};
}
