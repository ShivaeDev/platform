// No field to type in, because that would open the keyboard of a phone.
const TAKES_FOCUS = "button, a[href], input[type=checkbox], input[type=radio]:checked, select, p[tabindex]";

// What stands there now, or else what comes after it on the page, or before it. A button that is off takes no focus.
function focusNearest(place: HTMLElement, options: FocusOptions) {
	const page = place.closest("main") ?? document.body;
	const all = [...page.querySelectorAll<HTMLElement>(TAKES_FOCUS)];
	function comesAfter(each: HTMLElement) {
		return (place.compareDocumentPosition(each) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;
	}
	const within = all.filter((each) => place.contains(each));
	const after = all.filter((each) => comesAfter(each) && !place.contains(each));
	[...within, ...after, ...all.toReversed()].some((each) => {
		each.focus(options);
		return document.activeElement === each;
	});
}

export function keepsFocusIn(place: HTMLElement) {
	const ends = new AbortController();
	let used: Element | undefined;
	let byKey = false;
	function uses(event: Event) {
		used = event.target instanceof Element && place.contains(event.target) ? event.target : undefined;
		byKey = event instanceof MouseEvent && event.detail === 0;
	}
	for (const name of ["click", "focusin"]) {
		document.addEventListener(name, uses, { capture: true, signal: ends.signal });
	}
	const changes = new MutationObserver(() => {
		if (used?.isConnected !== false) {
			return;
		}
		used = undefined;
		if (document.activeElement === null || document.activeElement === document.body) {
			focusNearest(place, { focusVisible: byKey, preventScroll: true });
		}
	});
	changes.observe(place, { childList: true, subtree: true });
	return () => {
		ends.abort();
		changes.disconnect();
	};
}
