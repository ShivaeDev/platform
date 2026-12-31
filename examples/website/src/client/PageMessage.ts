import { Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Part } from "#client/state.ts";
import { Hand } from "#client/tools/toolbox.ts";

export const PageMessage = UiSchema.TaggedEnum({
	Arrived: {},
	Began: { at: Schema.Number },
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
	Took: { hand: Hand },
	TookToken: { left: Schema.Int },
});
