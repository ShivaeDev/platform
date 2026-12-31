import { Schema } from "effect";
import { together } from "#client/rubbedBy.ts";
import { Tool } from "#client/tools.ts";
import { type Heard, newestSave } from "#client/wallNow.ts";
import { CHALKS, PARTS, Rub } from "#modules/chalk/shapes.ts";

export const Part = Schema.Literals(PARTS);
export const State = Schema.Struct({
	colour: Schema.Literals(CHALKS),
	flipped: Schema.NullOr(Part),
	joining: Schema.Boolean,
	lastSave: Schema.NullOr(Schema.Number),
	made: Schema.Array(Schema.Int),
	newest: Schema.NullOr(Schema.Int),
	openedAt: Schema.Number,
	replaying: Schema.Boolean,
	rubbed: Schema.Array(Rub),
	tookMs: Schema.NullOr(Schema.Number),
	tool: Tool,
	unsent: Schema.Array(Rub),
});

export const START: typeof State.Type = {
	colour: "yellow",
	flipped: null,
	joining: false,
	lastSave: null,
	made: [],
	newest: null,
	openedAt: 0,
	replaying: false,
	rubbed: [],
	tookMs: null,
	tool: "chalk",
	unsent: [],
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
		tookMs: lastSave !== null && at > lastSave ? Math.max(1, sent - at) : tookMs,
	};
}

export function wipes(state: typeof State.Type, rubs: (typeof State.Type)["unsent"]): typeof State.Type {
	return { ...state, rubbed: together(state.rubbed, rubs), unsent: together(state.unsent, rubs) };
}
