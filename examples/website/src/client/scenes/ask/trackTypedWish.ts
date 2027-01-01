import { Effect, Queue, Stream } from "effect";
import { Mount } from "effect/ui";
import { DEFAULT_WISH } from "#client/scenes/AppOrder.ts";

function listenToTyping(element: HTMLElement, signal: AbortSignal, report: (wish: string) => void) {
	function selectDefaultWish() {
		if (element.textContent === DEFAULT_WISH) {
			getSelection()?.selectAllChildren(element);
		}
	}
	function finishOnEnter(event: KeyboardEvent) {
		if (event.key === "Enter") {
			event.preventDefault();
			element.blur();
		}
	}
	function restoreDefaultWish() {
		if (element.textContent.trim() === "") {
			element.textContent = DEFAULT_WISH;
		}
	}
	element.addEventListener("focus", selectDefaultWish, { signal });
	element.addEventListener("click", selectDefaultWish, { signal });
	element.addEventListener("input", () => report(element.textContent), { signal });
	element.addEventListener("keydown", finishOnEnter, { signal });
	element.addEventListener("blur", restoreDefaultWish, { signal });
}

// Mounted on the `contenteditable` element in which a visitor types what their app should do. It emits the text after every change they make. It
// does not emit when it puts the default wish back into an empty field, because an empty wish already counts as the default. The element is not an
// input because the wish stands in the middle of a sentence and has to break into lines with it.
export const trackTypedWish = Mount.makeStream("TypedWish", {}, (element: HTMLElement) =>
	Stream.callback<string>((queue) =>
		Effect.flatMap(Effect.abortSignal, (signal) => Effect.sync(() => listenToTyping(element, signal, (wish) => Queue.offerUnsafe(queue, wish)))),
	),
);
