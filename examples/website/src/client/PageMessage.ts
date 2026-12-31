import { Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Part } from "#client/state.ts";
import { Tool } from "#client/tools.ts";
import { CHALKS } from "#modules/chalk/shapes.ts";

export const PageMessage = UiSchema.TaggedEnum({
	Arrived: {},
	Coloured: { colour: Schema.Literals(CHALKS) },
	Dropped: {},
	Joined: {},
	LeftReplay: {},
	Made: { marks: Schema.Array(Schema.Number) },
	Opened: { at: Schema.Number },
	PressedJoin: {},
	PressedPart: { part: Part },
	PressedReplay: {},
	PressedWipe: { id: Schema.Int },
	SentRubs: {},
	Swiped: { swipe: Schema.Any },
	Took: { tool: Tool },
	TookToken: { left: Schema.Int },
});
