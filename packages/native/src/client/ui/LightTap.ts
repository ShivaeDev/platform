import { Effect } from "effect";
import { Command, Component } from "effect/ui";
import { phoneHaptics } from "#client/phoneHaptics.ts";
import { browserTap } from "#client/ui/browserTap.ts";

// A light tap when something is done.
export const LightTap = Command.make("LightTap", {}, () =>
	Effect.sync(() => {
		const tap = phoneHaptics()?.tap ?? browserTap;
		tap();
		return Component.noop;
	}),
);
