import { DateTime, Schema } from "effect";
import { Bucket, FULL, tookToken } from "#client/bucket.ts";
import { isTheirs } from "#client/isTheirs.ts";
import { Replayed } from "#client/replay.ts";
import { type RubsOn, rubsOn, withRub } from "#client/rubsOn.ts";
import { Order, WISH } from "#client/scenes/order.ts";
import { Hand, isWiper, widthOf } from "#client/tools/toolbox.ts";
import { type Heard, newestSave, wallNow } from "#client/wallNow.ts";
import type { Swipe } from "#client/wiperPointer.ts";
import { lifted, Passes, saved, swiped } from "#client/wiping.ts";
import { COLOURS } from "#modules/chalk/shapes.ts";

export const State = Schema.Struct({
	ahead: Schema.Number,
	bucket: Bucket,
	hand: Hand,
	joined: Schema.Literals(["unknown", "no", "yes"]),
	lastSave: Schema.NullOr(Schema.Number),
	made: Schema.Array(Schema.Number),
	newest: Schema.NullOr(Schema.Int),
	openedAt: Schema.Number,
	order: Order,
	passes: Passes,
	replayed: Schema.NullOr(Replayed),
	replaying: Schema.Boolean,
	rubs: Schema.declare((value): value is RubsOn => value instanceof Map),
	secret: Schema.Literals(["hidden", "planted", "open", "known"]),
	tookMs: Schema.NullOr(Schema.Number),
});

export const START: typeof State.Type = {
	ahead: 0,
	bucket: FULL,
	hand: { colour: "yellow", last: "chalk", strength: 2, tool: "none" },
	joined: "unknown",
	lastSave: null,
	made: [],
	newest: null,
	openedAt: 0,
	order: { adds: [], wish: WISH },
	passes: [],
	replayed: null,
	replaying: false,
	rubs: new Map(),
	secret: "hidden",
	tookMs: null,
};

const BRIGHT = COLOURS.filter((colour) => colour !== "white");

export function begun({ hand, ...state }: typeof State.Type, at: number): typeof State.Type {
	return { ...state, hand: { ...hand, colour: BRIGHT[at % BRIGHT.length] ?? "yellow" } };
}

// Chalk and wiper lie on each other in the order of their times, so the page counts in those of the server, however wrong its own clock is.
export function opened(state: typeof State.Type, { answers }: Heard, at: number): typeof State.Type {
	const openedAt = Math.max(...answers.map(({ answeredAt }) => answeredAt));
	return state.openedAt > 0 ? state : { ...state, ahead: openedAt - at, openedAt };
}

function withRubs(state: typeof State.Type, now: Heard): typeof State.Type {
	const { openedAt, passes, rubs } = state;
	const theirs = now.rubs.filter(isTheirs(openedAt)).toReversed();
	return { ...state, rubs: rubsOn(wallNow(now), [...theirs, ...passes], rubs) };
}

export function wiped(state: typeof State.Type, now: Heard, swipe: Swipe | undefined): typeof State.Type {
	const { ahead, hand, openedAt, passes, rubs } = state;
	const { strength, tool } = hand;
	if (swipe === undefined || !isWiper(tool)) {
		return { ...state, passes: lifted(passes) };
	}
	const at = DateTime.add(swipe.at, { milliseconds: ahead });
	const size = tool === "wiper" ? swipe.size : widthOf(tool, strength);
	const next = swiped(passes, { ...swipe, at, size, strength, tool }, `${openedAt}`);
	const latest = next.at(-1);
	return latest === undefined || latest === passes.at(-1) ? state : { ...state, passes: next, rubs: withRub(rubs, wallNow(now), latest) };
}

// An empty bucket ends the wiper where the last save took it, as it ends the chalk, and nothing waits for the next slice.
export function spent(state: typeof State.Type, now: Heard, left: number): typeof State.Type {
	const next = { ...state, bucket: tookToken(state.bucket, left) };
	return left > 0 ? next : withRubs({ ...next, passes: saved(state.passes) }, now);
}

export function arrived(state: typeof State.Type, now: Heard): typeof State.Type {
	const { lastSave, newest, tookMs } = state;
	if (newest === null && !now.isWhole) {
		return state;
	}
	const { at, sent } = newestSave(now);
	return {
		...withRubs(state, now),
		lastSave: Math.max(at, lastSave ?? 0),
		newest: newest ?? Math.max(0, ...now.notes.map(({ id }) => id)),
		tookMs: lastSave !== null && at > lastSave ? Math.max(1, sent - at) : tookMs,
	};
}
