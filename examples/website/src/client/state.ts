import { DateTime, Schema } from "effect";
import { Bucket, FULL } from "#client/bucket.ts";
import { isTheirs } from "#client/isTheirs.ts";
import { type RubsOn, rubsOn } from "#client/rubsOn.ts";
import { Tool } from "#client/tools.ts";
import { type Heard, newestSave, wallNow } from "#client/wallNow.ts";
import type { Swipe } from "#client/wiperPointer.ts";
import { lifted, Passes, swiped } from "#client/wiping.ts";
import { CHALKS, TOLD } from "#modules/chalk/shapes.ts";

export const Part = Schema.Literals(TOLD);
export const State = Schema.Struct({
	ahead: Schema.Number,
	bucket: Bucket,
	colour: Schema.Literals(CHALKS),
	flipped: Schema.NullOr(Part),
	joining: Schema.Boolean,
	lastSave: Schema.NullOr(Schema.Number),
	made: Schema.Array(Schema.Int),
	newest: Schema.NullOr(Schema.Int),
	openedAt: Schema.Number,
	passes: Passes,
	replaying: Schema.Boolean,
	rubs: Schema.declare((value): value is RubsOn => value instanceof Map),
	tookMs: Schema.NullOr(Schema.Number),
	tool: Tool,
});

export const START: typeof State.Type = {
	ahead: 0,
	bucket: FULL,
	colour: "yellow",
	flipped: null,
	joining: false,
	lastSave: null,
	made: [],
	newest: null,
	openedAt: 0,
	passes: [],
	replaying: false,
	rubs: new Map(),
	tookMs: null,
	tool: "chalk",
};

const BRIGHT = CHALKS.filter((colour) => colour !== "white");

// Chalk and wiper lie on each other in the order of their times, so the page counts in those of the server, however wrong its own clock is.
export function opened(state: typeof State.Type, { shown }: Heard, at: number): typeof State.Type {
	const openedAt = shown?.answeredAt ?? at;
	return state.openedAt > 0 ? state : { ...state, ahead: openedAt - at, colour: BRIGHT[at % BRIGHT.length] ?? "yellow", openedAt };
}

function withRubs(state: typeof State.Type, now: Heard): typeof State.Type {
	const { openedAt, passes, rubs } = state;
	const theirs = now.rubs?.rubs.filter(isTheirs(openedAt)).toReversed() ?? [];
	return { ...state, rubs: rubsOn(wallNow(now), [...theirs, ...passes], rubs) };
}

export function wiped(state: typeof State.Type, now: Heard, swipe: Swipe | undefined): typeof State.Type {
	const { ahead, openedAt, passes } = state;
	if (swipe === undefined) {
		return { ...state, passes: lifted(passes) };
	}
	const at = DateTime.add(swipe.at, { milliseconds: ahead });
	return withRubs({ ...state, passes: swiped(passes, { ...swipe, at }, `${openedAt}`) }, now);
}

// The first answer only says what was there before. After it, a newer save gives a new time.
export function arrived(state: typeof State.Type, now: Heard): typeof State.Type {
	if (now.shown === undefined || now.growing === undefined) {
		return state;
	}
	const { lastSave, newest, tookMs } = state;
	const { at, sent } = newestSave(now);
	return {
		...withRubs(state, now),
		lastSave: Math.max(at, lastSave ?? 0),
		newest: newest ?? Math.max(0, ...now.shown.notes.map(({ id }) => id)),
		tookMs: lastSave !== null && at > lastSave ? Math.max(1, sent - at) : tookMs,
	};
}
