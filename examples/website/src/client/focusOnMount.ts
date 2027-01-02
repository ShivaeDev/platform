import { Effect } from "effect";
import { Component, Mount } from "effect/ui";

// Focuses the first text field inside an element as soon as the element is on the page. The note editor uses it, so a tap on the chalkboard is enough to
// start typing. The page doesn't scroll, because the editor opens where the visitor tapped.
export const focusOnMount = Mount.make("FocusOnMount", {}, (element: Element) =>
	Effect.sync(() => {
		element.querySelector("textarea")?.focus({ preventScroll: true });
		return Component.noop;
	}),
);
