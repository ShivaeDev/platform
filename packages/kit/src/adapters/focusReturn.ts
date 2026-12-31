const TAKES_FOCUS = "button, a[href], input, select, textarea";
const cameFrom = new WeakMap<Element, HTMLElement>();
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

function startOf(node: HTMLElement) {
	const focused = document.activeElement;
	if (!(focused instanceof HTMLElement) || focused === document.body) {
		return left;
	}
	const outer = focused.closest("[data-dialog-portal]");
	return outer === null || outer.contains(node) ? focused : cameFrom.get(outer);
}

// Where the focus belongs after a dialog: the button that opened it, or the one that opened the menu in which that button stood.
export const focusReturn = {
	comes(node: HTMLElement) {
		const start = startOf(node);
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
			if (document.activeElement === document.body) {
				const next = start?.isConnected ? start : near.map(takesFocus).find((each) => each !== null);
				next?.focus({ preventScroll: true });
			}
		});
	},
};
