import { Schema } from "effect";
import { ReplayFrame } from "#client/dayReplay.ts";
import { OwnWiperPaths } from "#client/OwnWiperPath.ts";
import { AppOrder, DEFAULT_WISH } from "#client/scenes/AppOrder.ts";
import { RateLimit, UNUSED_RATE_LIMIT } from "#client/tokenBucket.ts";
import { ToolInHand } from "#client/tools/toolbox.ts";
import type { WiperPathsByNote } from "#client/wiperPathsByNote.ts";

// What this window knows besides the shared chalkboard.
// `secretStage`: the secret is the live part of the page below the flower. It is "hidden" until the visitor has drawn the flower, "opening" for a few
// seconds, "open" once it is there and "found" once they have scrolled to it. It is "unknown" until the server has said whether they have a session.
// `order`: the app that the visitor puts together in the first scene.
// `ownNoteKeys`: the texts and lines of this visitor, by id or, for a line that has no id yet, by the time in milliseconds at which it began.
// `ownWiperPaths`: the strokes of this window's erasers. `wiperPathsByNote`: for each note, everybody's strokes that cross it.
// `newestNoteIdAtOpen`: a note with a higher id was made while the page was open. It is null until the chalkboard has loaded.
// `openedAtMs`: the server's time when the page opened, 0 until it is known. `serverClockOffsetMs`: how far the server's clock is ahead.
// `lastSaveDelayMs`: how long after somebody's newest save the server had answered this window with it.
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
