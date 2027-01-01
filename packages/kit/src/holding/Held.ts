import { Predicate, Schema } from "effect";
import { Drawing } from "#holding/Drawing.ts";
import { Press } from "#holding/Press.ts";

// Which control it is, by identity. It is no plain data, so that `next` is still there to read when the control has gone.
export interface Me {
	next?: Press["does"]["runs"];
}

// `left`: what the page drew last while it was open, so a panel that closes does not change its words on the way out. `next`: who changes their
// mind presses a switch again, and that runs once the first is answered.
export const Held = Schema.Struct({
	asking: Schema.Boolean,
	failed: Schema.UndefinedOr(Schema.String),
	item: Schema.UndefinedOr(Schema.String),
	left: Schema.UndefinedOr(Schema.instanceOf(Drawing)),
	me: Schema.declare((is): is is Me => Predicate.isObject(is)),
	next: Schema.UndefinedOr(Schema.instanceOf(Press)),
	open: Schema.Boolean,
	press: Schema.UndefinedOr(Schema.instanceOf(Press)),
	running: Schema.Boolean,
	wants: Schema.UndefinedOr(Schema.Unknown),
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
