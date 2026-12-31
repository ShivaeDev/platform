import { Effect, Layer } from "effect";
import { focusBeside, type Gone } from "#focusBeside.ts";

function elementAt(node: Node | null, side: "nextElementSibling" | "previousElementSibling") {
	if (node instanceof Element) {
		return node;
	}
	return node instanceof CharacterData ? node[side] : null;
}

function placeLeft(gone: Gone, { nextSibling, previousSibling, removedNodes, target }: MutationRecord): Gone {
	return [...removedNodes].some((removed) => removed.contains(gone.at))
		? { at: target, beside: [elementAt(nextSibling, "nextElementSibling"), elementAt(previousSibling, "previousElementSibling")] }
		: gone;
}

// What a press does often takes its own button along: a row that is removed, a question that is answered. The browser then drops the focus to
// the top of the page and a screen reader says nothing. So what stood beside it gets the focus, and else the part of the page it was in,
// which is then read. Where somebody went to another page, the router says so and starts it at the top.
export function watchLostFocus(): () => void {
	const ends = new AbortController();
	let last: { readonly element: Element; readonly page: string } | undefined;
	let given: Element | undefined;
	function onFocus() {
		const { activeElement } = document;
		last = activeElement === null ? undefined : { element: activeElement, page: window.location.pathname };
	}
	// A key that is held down presses again and again, and would remove one row after the other.
	function onKey(event: KeyboardEvent) {
		if (event.repeat && event.key === "Enter" && given !== undefined && event.target === given) {
			event.preventDefault();
		}
	}
	const removals = new MutationObserver((records) => {
		if (last === undefined || last.element.isConnected) {
			return;
		}
		const { element, page } = last;
		const gone = records.reduce<Gone>(placeLeft, { at: element, beside: [] });
		if (gone.at === element) {
			return;
		}
		last = undefined;
		requestAnimationFrame(() => {
			if (document.activeElement === document.body && window.location.pathname === page) {
				given = focusBeside(element, gone);
			}
		});
	});
	removals.observe(document.body, { childList: true, subtree: true });
	document.addEventListener("focusin", onFocus, { signal: ends.signal });
	document.addEventListener("click", onFocus, { capture: true, signal: ends.signal });
	document.addEventListener("keydown", onKey, { capture: true, signal: ends.signal });
	return () => {
		removals.disconnect();
		ends.abort();
	};
}

export const lostFocus = Layer.effectDiscard(
	Effect.acquireRelease(
		Effect.sync(() => (typeof document === "undefined" ? undefined : watchLostFocus())),
		(stop) => Effect.sync(() => stop?.()),
	),
);
