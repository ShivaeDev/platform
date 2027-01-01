import { Effect } from "effect";
import { Command, Component } from "effect/ui";
import { phoneHaptics } from "#client/phoneHaptics.ts";

const LENGTH_MS = 400;

// Long enough to be felt in a pocket: a rest that is over, a timer that rings. A browser on an iPhone cannot do it.
export const Vibrate = Command.make("Vibrate", {}, () =>
	Effect.sync(() => {
		const phone = phoneHaptics();
		if (phone === undefined) {
			navigator.vibrate?.(LENGTH_MS);
		} else {
			phone.vibrate(LENGTH_MS);
		}
		return Component.noop;
	}),
);
