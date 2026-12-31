import { Effect } from "effect";
import { Component, Mount } from "effect/ui";

// Chalk and wiper are dragged over the words of the page, which must not get selected on the way.
export const keepsText = Mount.make("KeepsText", {}, (node: Element) =>
	Effect.acquireRelease(
		Effect.sync(() => {
			const ended = new AbortController();
			node.addEventListener(
				"selectstart",
				(event) => {
					if (!(event.target instanceof HTMLInputElement)) {
						event.preventDefault();
					}
				},
				{ signal: ended.signal },
			);
			return ended;
		}),
		(ended) => Effect.sync(() => ended.abort()),
	).pipe(Effect.as(Component.noop)),
);
