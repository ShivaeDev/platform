import { lastPressed } from "#takesOnePress.ts";

const TAKES_FOCUS = "button, a[href], input, select, textarea";
const cameFrom = new WeakMap<Element, HTMLElement>();
const openedAt = new WeakMap<Element, string>();
let left: HTMLElement | undefined;

function takesFocus(near: Element | null) {
	if (near?.isConnected !== true) {
		return null;
	}
	return near instanceof HTMLElement && near.matches(TAKES_FOCUS) ? near : near.querySelector<HTMLElement>(TAKES_FOCUS);
}

function besides(start: HTMLElement) {
	const found: (Element | null)[] = [];
	for (let at: Element | null = start; at !== null; at = at.parentElement) {
		found.push(at.nextElementSibling, at.previousElementSibling);
	}
	return found;
}

function isHolding(focused: Element | null, control: Element | null) {
	return focused === null || focused === document.body || (focused !== control && focused.contains(control));
}

// Safari gives the focus to no button that is pressed, and leaves it on what stands around the button.
function beganAt() {
	const focused = document.activeElement;
	const pressed = lastPressed();
	if (!isHolding(focused, pressed)) {
		return focused;
	}
	return left ?? (pressed?.matches(TAKES_FOCUS) ? pressed : focused);
}

function startOf(node: HTMLElement) {
	const began = beganAt();
	if (!(began instanceof HTMLElement) || began === document.body) {
		return undefined;
	}
	const outer = began.closest("[data-dialog-portal]");
	return outer === null || outer.contains(node) ? began : cameFrom.get(outer);
}

export const focusReturn = {
	comes(node: HTMLElement) {
		const start = startOf(node);
		openedAt.set(node, location.pathname);
		if (start !== undefined) {
			cameFrom.set(node, start);
		}
	},
	goes(node: HTMLElement) {
		const start = cameFrom.get(node);
		left = start;
		// What the answer did may have taken the button with it, as a row that is deleted. Then what stood beside it gets the focus.
		const near = start === undefined ? [] : besides(start);
		requestAnimationFrame(() => {
			left = undefined;
			if (isHolding(document.activeElement, start ?? null)) {
				const isSamePage = openedAt.get(node) === location.pathname;
				const beside = isSamePage ? near : [];
				const next = start?.isConnected ? start : beside.map(takesFocus).find((each) => each !== null);
				next?.focus({ preventScroll: true });
			}
		});
	},
};
