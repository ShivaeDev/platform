import { Schema } from "effect";
import { Drawing } from "#holding/Drawing.ts";
import { Press } from "#holding/Press.ts";

// `left`: what the page drew last while it was open, so a panel that closes does not change its words on the way out. `next`: who changes their
// mind presses a switch again, and that runs once the first is answered.
export const Held = Schema.Struct({
	asking: Schema.Boolean,
	failed: Schema.UndefinedOr(Schema.String),
	item: Schema.UndefinedOr(Schema.String),
	left: Schema.UndefinedOr(Schema.instanceOf(Drawing)),
	me: Schema.ObjectKeyword,
	next: Schema.UndefinedOr(Schema.instanceOf(Press)),
	open: Schema.Boolean,
	press: Schema.UndefinedOr(Schema.instanceOf(Press)),
	running: Schema.Boolean,
	wants: Schema.Unknown,
});
export type Held = typeof Held.Type;

export function heldAtFirst(): Held {
	return {
		asking: false,
		failed: undefined,
		item: undefined,
		left: undefined,
		me: {},
		next: undefined,
		open: false,
		press: undefined,
		running: false,
		wants: undefined,
	};
}
