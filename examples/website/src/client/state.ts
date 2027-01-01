import { DateTime, Schema } from "effect";
import { type BoardData, findNewestSave, notesWithSavedPieces } from "#client/BoardData.ts";
import { ReplayFrame } from "#client/dayReplay.ts";
import { isFromAnotherWindow } from "#client/isFromAnotherWindow.ts";
import { extendWiperPath, keepOnlySavedPaths, liftWiper, OwnWiperPaths } from "#client/OwnWiperPath.ts";
import { AppOrder, DEFAULT_WISH } from "#client/scenes/AppOrder.ts";
import { RateLimit, UNUSED_RATE_LIMIT, updateRateLimit } from "#client/tokenBucket.ts";
import { isWipingTool, ToolInHand, toolWidth } from "#client/tools/toolbox.ts";
import type { WiperTouch } from "#client/trackWiperPointer.ts";
import { addPathToNotes, groupPathsByNote, type WiperPathsByNote } from "#client/wiperPathsByNote.ts";
import { COLOURS } from "#modules/chalk/shapes.ts";

// What this window knows besides the board data, which is what it has read of the shared chalkboard. The secret is the live part of the page below the
// flower. It opens a few seconds after a visitor has drawn the flower, which gives them a session, and is found once they have seen it; its stage is
// unknown until the server has said whether there is a session. `order` is the app that they put together on the page to ask for. A note with an id
// above `newestNoteIdAtOpen` was made while the page was open. `openedAtMs` is the server's time when the page opened, taken from its first answers
// and 0 until then, and `serverClockOffsetMs` is how far the server's clock is ahead. `lastSaveDelayMs` is how long after the newest save the server
// answered with it. `wiperPathsByNote` has, for each note, the strokes of erasers that cross it.
export const State = Schema.Struct({
	hand: ToolInHand,
	isReplaying: Schema.Boolean,
	lastSaveDelayMs: Schema.NullOr(Schema.Number),
	newestNoteIdAtOpen: Schema.NullOr(Schema.Int),
	newestSaveAtMs: Schema.NullOr(Schema.Number),
	openedAtMs: Schema.Number,
	order: AppOrder,
	ownNoteKeys: Schema.Array(Schema.Number),
	ownWiperPaths: OwnWiperPaths,
	rateLimit: RateLimit,
	replayFrame: Schema.NullOr(ReplayFrame),
	secretStage: Schema.Literals(["unknown", "hidden", "opening", "open", "found"]),
	serverClockOffsetMs: Schema.Number,
	wiperPathsByNote: Schema.declare((value): value is WiperPathsByNote => value instanceof Map),
});

const MEDIUM_STRENGTH = 2;

export const INITIAL_STATE: typeof State.Type = {
	hand: { colour: "yellow", lastTool: "chalk", strength: MEDIUM_STRENGTH, tool: "none" },
	isReplaying: false,
	lastSaveDelayMs: null,
	newestNoteIdAtOpen: null,
	newestSaveAtMs: null,
	openedAtMs: 0,
	order: { features: [], wish: DEFAULT_WISH },
	ownNoteKeys: [],
	ownWiperPaths: [],
	rateLimit: UNUSED_RATE_LIMIT,
	replayFrame: null,
	secretStage: "unknown",
	serverClockOffsetMs: 0,
	wiperPathsByNote: new Map(),
};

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
	const extendedPaths = extendWiperPath(ownWiperPaths, { ...touch, at: serverTime, size, strength, tool }, `${openedAtMs}`);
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
