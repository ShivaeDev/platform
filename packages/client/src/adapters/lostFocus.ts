import { Effect, Layer } from "effect";

const TAKES_FOCUS = "button:not(:disabled), a[href]";
const PLACES = "main, section, [role=dialog], [role=alertdialog]";

function elementAt(node: Node | null, side: "nextElementSibling" | "previousElementSibling") {
	if (node instanceof Element) {
		return node;
	}
	return node instanceof CharacterData ? node[side] : null;
}

function takesFocus(near: Element | null) {
	return near?.matches(TAKES_FOCUS) === true ? near : (near?.querySelector(TAKES_FOCUS) ?? null);
}

function* besides(at: Element, place: Element, beside: readonly (Element | null)[]) {
	yield* beside;
	for (let around: Element | null = at; around !== null && around !== place; around = around.parentElement) {
		yield around.nextElementSibling;
		yield around.previousElementSibling;
	}
}

interface Gone {
	readonly at: Node;
	readonly beside: readonly (Element | null)[];
}

function placeLeft(gone: Gone, { nextSibling, previousSibling, removedNodes, target }: MutationRecord): Gone {
	return [...removedNodes].some((removed) => removed.contains(gone.at))
		? { at: target, beside: [elementAt(nextSibling, "nextElementSibling"), elementAt(previousSibling, "previousElementSibling")] }
		: gone;
}

function focusBeside({ at, beside }: Gone) {
	const from = at instanceof Element && at.isConnected ? at : null;
	const place = from?.closest(PLACES) ?? null;
	const near = from !== null && place !== null ? [...besides(from, place, beside)].map(takesFocus).find((each) => each?.isConnected) : undefined;
	const next = near ?? place ?? document.querySelector("main");
	if (next !== near) {
		next?.setAttribute("tabindex", "-1");
	}
	if (next instanceof HTMLElement) {
		next.focus({ preventScroll: true });
	}
}

// What a press does often takes its own button along: a row that is removed, a question that is answered. The browser then drops the focus to
// the top of the page and a screen reader says nothing. So what stood beside it gets the focus, and else the part of the page it was in,
// which is then read. Where somebody went to another page, the router says so and starts it at the top.
function watchLostFocus(): () => void {
	let last: { readonly element: Element; readonly page: string } | undefined;
	function onFocus() {
		const { activeElement } = document;
		last = activeElement === null ? undefined : { element: activeElement, page: window.location.pathname };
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
		// A dialog that closes and a page that opens bring the focus back themselves until then.
		requestAnimationFrame(() => {
			if (document.activeElement === document.body && window.location.pathname === page) {
				focusBeside(gone);
			}
		});
	});
	removals.observe(document.body, { childList: true, subtree: true });
	document.addEventListener("focusin", onFocus);
	return () => {
		removals.disconnect();
		document.removeEventListener("focusin", onFocus);
	};
}

export const lostFocus =
	typeof document === "undefined"
		? Layer.empty
		: Layer.effectDiscard(Effect.acquireRelease(Effect.sync(watchLostFocus), (stop) => Effect.sync(stop)));
