import { Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Replayed } from "#client/replay.ts";
import { Order } from "#client/scenes/order.ts";
import { Hand } from "#client/tools/toolbox.ts";

export const PageMessage = UiSchema.TaggedEnum({
	Arrived: {},
	Began: { at: Schema.Number },
	Checked: {},
	Dropped: {},
	Joined: { isIn: Schema.Boolean },
	LeftReplay: {},
	Made: { marks: Schema.Array(Schema.Number) },
	Opened: { at: Schema.Number },
	Ordered: { order: Order },
	Planted: { left: Schema.Int },
	PressedJoin: {},
	PressedReplay: {},
	PressedWipe: { id: Schema.Int },
	Replayed: { shown: Replayed },
	SentRubs: {},
	Swiped: { swipe: Schema.Any },
	Took: { hand: Hand },
	TookToken: { left: Schema.Int },
});
