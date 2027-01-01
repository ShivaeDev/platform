import { Effect, Queue, Stream } from "effect";
import { Mount } from "effect/ui";
import { WISH } from "#client/scenes/order.ts";

function listens(node: HTMLElement, report: (wish: string) => void) {
	const ended = new AbortController();
	const { signal } = ended;
	function marks() {
		if (node.textContent === WISH) {
			getSelection()?.selectAllChildren(node);
		}
	}
	node.addEventListener("focus", marks, { signal });
	node.addEventListener("click", marks, { signal });
	node.addEventListener("input", () => report(node.textContent), { signal });
	node.addEventListener(
		"keydown",
		(event) => {
			if (event.key === "Enter") {
				event.preventDefault();
				node.blur();
			}
		},
		{ signal },
	);
	node.addEventListener(
		"blur",
		() => {
			if (node.textContent.trim() === "") {
				node.textContent = WISH;
				report(WISH);
			}
		},
		{ signal },
	);
	return ended;
}

// The wish is written inside the sentence and breaks into lines with it, which an input cannot do.
export const wishBox = Mount.makeStream("WishBox", {}, (node: HTMLElement) =>
	Stream.callback<string>((queue) =>
		Effect.acquireRelease(
			Effect.sync(() => listens(node, (wish) => Queue.offerUnsafe(queue, wish))),
			(ended) => Effect.sync(() => ended.abort()),
		),
	),
);
