import { Schema } from "effect";
import { Bucket, FULL } from "#client/bucket.ts";
import { rubsOn } from "#client/rubsOn.ts";
import { Tool } from "#client/tools.ts";
import { type Heard, newestSave } from "#client/wallNow.ts";
import type { Pass } from "#client/wiping.ts";
import { CHALKS, TOLD } from "#modules/chalk/shapes.ts";

export const Part = Schema.Literals(TOLD);
export const State = Schema.Struct({
	bucket: Bucket,
	colour: Schema.Literals(CHALKS),
	flipped: Schema.NullOr(Part),
	joining: Schema.Boolean,
	lastSave: Schema.NullOr(Schema.Number),
	made: Schema.Array(Schema.Int),
	newest: Schema.NullOr(Schema.Int),
	openedAt: Schema.Number,
	passes: Schema.Array(Schema.declare((value): value is Pass => typeof value === "object")),
	replaying: Schema.Boolean,
	rubs: Schema.declare((value): value is ReturnType<typeof rubsOn> => value instanceof Map),
	tookMs: Schema.NullOr(Schema.Number),
	tool: Tool,
});

export const START: typeof State.Type = {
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

// The first answer only says what was there before. After it, a newer save gives a new time.
export function arrived(state: typeof State.Type, now: Heard): typeof State.Type {
	if (now.shown === undefined || now.growing === undefined) {
		return state;
	}
	const { lastSave, newest, tookMs } = state;
	const { at, sent } = newestSave(now);
	return {
		...state,
		lastSave: Math.max(at, lastSave ?? 0),
		newest: newest ?? Math.max(0, ...now.shown.notes.map(({ id }) => id)),
		rubs: rubsOn(now.shown.notes, now.rubs?.rubs ?? []),
		tookMs: lastSave !== null && at > lastSave ? Math.max(1, sent - at) : tookMs,
	};
}
