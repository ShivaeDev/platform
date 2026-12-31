import { Schema } from "effect";
import { Pen } from "#client/pen.ts";
import { Tool } from "#client/tools.ts";
import { PARTS } from "#modules/chalk/shapes.ts";

export const Part = Schema.Literals(PARTS);
export const State = Schema.Struct({
	flipped: Schema.NullOr(Part),
	joining: Schema.Boolean,
	newest: Schema.NullOr(Schema.Int),
	openedAt: Schema.Number,
	pen: Schema.NullOr(Pen),
	replaying: Schema.Boolean,
	sent: Schema.NullOr(Schema.Struct({ at: Schema.NullOr(Schema.Number), id: Schema.Int })),
	tookMs: Schema.NullOr(Schema.Number),
	tool: Tool,
});

export const START: typeof State.Type = {
	flipped: null,
	joining: false,
	newest: null,
	openedAt: 0,
	pen: null,
	replaying: false,
	sent: null,
	tookMs: null,
	tool: "chalk",
};
