import { Effect } from "effect";
import { Component, Mount } from "effect/ui";

// Puts the cursor into the first box of what has just appeared, so that a tap on the page is enough to start writing.
export const takesFocus = Mount.make("TakesFocus", {}, (node: Element) =>
	Effect.sync(() => {
		node.querySelector("input")?.focus({ preventScroll: true });
		return Component.noop;
	}),
);
