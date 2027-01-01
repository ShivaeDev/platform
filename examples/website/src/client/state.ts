import { DateTime, Schema } from "effect";
import { type BoardData, findNewestSave, notesWithSavedPieces } from "#client/BoardData.ts";
import { ReplayFrame } from "#client/dayReplay.ts";
import { isFromAnotherWindow } from "#client/isFromAnotherWindow.ts";
import { extendWiperPath, keepOnlySavedPaths, liftWiper, OwnWiperPaths } from "#client/OwnWiperPath.ts";
import { AppOrder, DEFAULT_WISH } from "#client/scenes/AppOrder.ts";
import { FULL_BUCKET, TokenBucket, updateBucket } from "#client/tokenBucket.ts";
import { isWipingTool, ToolInHand, toolWidth } from "#client/tools/toolbox.ts";
import type { WiperTouch } from "#client/trackWiperPointer.ts";
import { addPathToNotes, groupPathsByNote, type WiperPathsByNote } from "#client/wiperPathsByNote.ts";
import { COLOURS } from "#modules/chalk/shapes.ts";

// What this window knows besides the board data, which is what it has read of the shared chalkboard. Drawing a flower turns a stranger into a guest
// and opens the secret, the live part of the page below the flower: it is hidden, opening after a few seconds, open, and found once the visitor has
// seen it. `bucket` is their rate limit: it holds tokens of eight slices, and each save costs one slice. `order` is the app that they put together on
// the page to ask for: the features it `features` and the `wish` they type. `lastSaveDelayMs` is how long after the newest save the server answered
// with it, and a note with an id above `newestNoteIdAtOpen` was made while the page was open. `openedAtMs` is the server's time when the page opened,
// 0 until it is known; the keys of this window's wiper paths, its strokes of an eraser, start with it. `serverClockOffsetMs` is how far the server's
// clock is ahead.
export const State = Schema.Struct({
	bucket: TokenBucket,
	guestStatus: Schema.Literals(["unknown", "stranger", "guest"]),
	hand: ToolInHand,
	isReplaying: Schema.Boolean,
	lastSaveDelayMs: Schema.NullOr(Schema.Number),
	newestNoteIdAtOpen: Schema.NullOr(Schema.Int),
	newestSaveAtMs: Schema.NullOr(Schema.Number),
	openedAtMs: Schema.Number,
	order: AppOrder,
	ownNoteKeys: Schema.Array(Schema.Number),
	ownWiperPaths: OwnWiperPaths,
	replayFrame: Schema.NullOr(ReplayFrame),
	secretStage: Schema.Literals(["hidden", "opening", "open", "found"]),
	serverClockOffsetMs: Schema.Number,
	wiperPathsByNote: Schema.declare((value): value is WiperPathsByNote => value instanceof Map),
});

const MEDIUM_STRENGTH = 2;

export const INITIAL_STATE: typeof State.Type = {
	bucket: FULL_BUCKET,
	guestStatus: "unknown",
	hand: { colour: "yellow", lastTool: "chalk", strength: MEDIUM_STRENGTH, tool: "none" },
	isReplaying: false,
	lastSaveDelayMs: null,
	newestNoteIdAtOpen: null,
	newestSaveAtMs: null,
	openedAtMs: 0,
	order: { features: [], wish: DEFAULT_WISH },
	ownNoteKeys: [],
	ownWiperPaths: [],
	replayFrame: null,
	secretStage: "hidden",
	serverClockOffsetMs: 0,
	wiperPathsByNote: new Map(),
};

const MIN_SAVE_MS = 1;
const BRIGHT_COLOURS = COLOURS.filter((colour) => colour !== "white");

export function pickRandomColour({ hand, ...state }: typeof State.Type, browserTime: number): typeof State.Type {
	return { ...state, hand: { ...hand, colour: BRIGHT_COLOURS[browserTime % BRIGHT_COLOURS.length] ?? "yellow" } };
}

export function becomeGuest(state: typeof State.Type): typeof State.Type {
	return { ...state, guestStatus: "guest", secretStage: state.secretStage === "hidden" ? "opening" : state.secretStage };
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
	if (newestPath === undefined || newestPath === ownWiperPaths.at(-1)) {
		return state;
	}
	return {
		...state,
		ownWiperPaths: extendedPaths,
		wiperPathsByNote: addPathToNotes(wiperPathsByNote, notesWithSavedPieces(boardData), newestPath),
	};
}

// With an empty bucket nothing can be saved, so this window's wiper paths are cut back to what the server has of them.
export function applySlicesLeft(state: typeof State.Type, boardData: BoardData, slicesLeft: number): typeof State.Type {
	const updated = { ...state, bucket: updateBucket(state.bucket, slicesLeft) };
	return slicesLeft > 0 ? updated : updateWiperPathsByNote({ ...updated, ownWiperPaths: keepOnlySavedPaths(state.ownWiperPaths) }, boardData);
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
		lastSaveDelayMs: isNewSave ? Math.max(MIN_SAVE_MS, newestSave.answeredAtMs - newestSave.newestSaveAtMs) : lastSaveDelayMs,
		newestNoteIdAtOpen: newestNoteIdAtOpen ?? Math.max(0, ...boardData.notes.map(({ id }) => id)),
		newestSaveAtMs: Math.max(newestSave.newestSaveAtMs, newestSaveAtMs ?? 0),
	};
}
