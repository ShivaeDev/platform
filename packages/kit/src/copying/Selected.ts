import { Effect } from "effect";
import { Component, Mount } from "effect/ui";

// A long text is hard to select with a finger, so it arrives selected.
export const Selected = Mount.make("KitSelected", {}, (node: HTMLTextAreaElement) =>
	Effect.sync(() => {
		node.focus();
		node.select();
		return Component.noop;
	}),
);
