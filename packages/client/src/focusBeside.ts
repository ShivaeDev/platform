const TAKES_FOCUS = "button:not(:disabled), a[href], input[type=checkbox], input[type=radio]:checked, select, p[tabindex]";
const PLACES = "main, section, [role=dialog], [role=alertdialog]";

export interface Gone {
	readonly at: Node;
	readonly beside: readonly (Element | null)[];
}

function focused(element: Element) {
	if (element instanceof HTMLElement) {
		element.focus({ preventScroll: true });
	}
	return document.activeElement === element;
}

// The browser refuses one that is hidden, such as the button of a closed dialog, so then the next one gets it.
function focusedIn(near: Element) {
	return [...(near.matches(TAKES_FOCUS) ? [near] : []), ...near.querySelectorAll(TAKES_FOCUS)].find(focused);
}

function* besides(at: Element, place: Element, beside: Gone["beside"]) {
	yield* beside;
	if (at !== place) {
		yield at;
	}
	for (let around: Element | null = at; around !== null && around !== place; around = around.parentElement) {
		yield around.nextElementSibling;
		yield around.previousElementSibling;
	}
}

function focusPlace(place: Element | null) {
	place?.setAttribute("tabindex", "-1");
	if (place !== null) {
		focused(place);
	}
}

// Focuses what stands where `element` was, and returns it. Who was typing in it goes on for a moment, and a space would press a button, so
// then the part of the page gets the focus.
export function focusBeside(element: Element, { at, beside }: Gone): Element | undefined {
	const from = at instanceof Element && at.isConnected ? at : null;
	const place = from?.closest(PLACES) ?? null;
	if (from !== null && place !== null && element.matches(TAKES_FOCUS)) {
		for (const near of besides(from, place, beside)) {
			const next = near?.isConnected === true ? focusedIn(near) : undefined;
			if (next !== undefined) {
				return next;
			}
		}
	}
	focusPlace(place ?? document.querySelector("main"));
	return undefined;
}
