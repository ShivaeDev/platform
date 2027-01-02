import { watchTab } from "#ui/watchTab.ts";

const CORNER = '[role="region"][aria-live]';
const DIALOG = '[role$="dialog"]';
const CONTROL = 'button, a[href], input:not([type="hidden"]), select, textarea, [tabindex="0"]';
const WAITING = 'select[aria-busy="true"]';
const TYPED_IN = 'textarea, input:not([type="checkbox"], [type="radio"], [type="button"], [type="submit"])';

interface Step {
	readonly at: number;
	readonly nth: number;
	readonly parent: Element;
}

interface Stop {
	readonly area: Element;
	readonly control: HTMLElement;
	readonly page: string;
	readonly steps: readonly Step[];
}

function controlsIn(element: Element) {
	const inside = [...element.querySelectorAll<HTMLElement>(CONTROL)];
	const all = element instanceof HTMLElement && element.matches(CONTROL) ? [element, ...inside] : inside;
	return all.filter((each) => each.closest(`[inert], [aria-hidden="true"], :disabled`) === null && each.closest(DIALOG) === element.closest(DIALOG));
}

function stopAt(control: HTMLElement): Stop | undefined {
	if (control.closest(CORNER) !== null) {
		return undefined;
	}
	const area = control.parentElement?.closest(`${DIALOG}, main, nav, header, aside, footer`) ?? document.body;
	const steps: Step[] = [];
	let child: Element = control;
	while (child !== area && child.parentElement !== null) {
		const parent = child.parentElement;
		steps.push({ at: [...parent.children].indexOf(child), nth: controlsIn(child).indexOf(control), parent });
		child = parent;
	}
	return { area, control, page: location.pathname, steps };
}

function placesIn(element: Element | undefined, { control }: Stop, nth: number): readonly HTMLElement[] {
	if (!(element instanceof HTMLElement)) {
		return [];
	}
	const mayType = control.matches(WAITING) && globalThis.matchMedia("(pointer: fine)").matches;
	const controls = controlsIn(element).filter((each) => mayType || each.matches(TYPED_IN) === control.matches(TYPED_IN));
	return [...controls.slice(nth, nth + 1), ...controls, ...(element.matches(CONTROL) || element.textContent.trim() === "" ? [] : [element])];
}

function placesOf(stop: Stop): readonly HTMLElement[] {
	const { area, steps } = stop;
	if (!area.isConnected) {
		return [...document.querySelectorAll<HTMLElement>("main h1")];
	}
	const left = steps.slice(steps.findIndex((each) => each.parent.isConnected));
	const near = left.flatMap(({ at, nth, parent }) => [at, at + 1, at - 1].flatMap((each) => placesIn(parent.children[each], stop, nth)));
	return [...near, ...area.querySelectorAll<HTMLElement>("h1, h2")];
}

function takesFocus(place: HTMLElement, goesByTab: boolean) {
	const isControl = place.matches(CONTROL);
	if (!isControl) {
		place.setAttribute("tabindex", "-1");
	}
	place.focus({ preventScroll: true, ...(!(isControl || goesByTab) && { focusVisible: false }) });
	return document.activeElement === place;
}

function isLost() {
	return document.activeElement === null || document.activeElement === document.body;
}

// Whoever uses the keyboard or a screen reader stays where they were when the control under their focus goes: what now stands in its place gets
// the focus, and after a notice the control that they came from. The browser would leave it on nothing, and the next Tab would start at the top.
// Between fields and buttons it never changes: a field opens the keyboard of a phone, and the next space of somebody who is typing would press a
// button. Effect gives the focus back after Dismiss by itself, but not when a notice goes because its Undo worked.
export function focusStays(): () => void {
	const stopping = new AbortController();
	const listens = { capture: true, signal: stopping.signal };
	let stop: Stop | undefined;
	let inCorner: HTMLElement | undefined;
	let pressedOn: EventTarget | null = null;
	const goesByTab = watchTab(stopping.signal);

	function onThisPage() {
		return stop?.page === location.pathname ? stop : undefined;
	}
	function returnsToThePage() {
		if (!stopping.signal.aborted && isLost() && stop?.control.isConnected === true) {
			takesFocus(stop.control, goesByTab());
		}
	}
	function look() {
		stop = onThisPage();
		if (!stopping.signal.aborted && isLost() && stop?.control.isConnected === false && (stop.area.isConnected || stop.area.matches(DIALOG))) {
			placesOf(stop).some((place) => takesFocus(place, goesByTab()));
		}
	}
	document.addEventListener(
		"focusin",
		({ target }) => {
			if (target === document.body) {
				stop = onThisPage();
			}
			inCorner = target instanceof HTMLElement && target.closest(CORNER) !== null ? target : undefined;
			stop = target instanceof HTMLElement && !isLost() ? (stopAt(target) ?? stop) : stop;
		},
		listens,
	);
	document.addEventListener(
		"pointerup",
		() =>
			requestAnimationFrame(() => {
				stop = isLost() && stop?.control.isConnected === true ? undefined : stop;
			}),
		listens,
	);
	// Enter held down presses what gets the focus, again and again: one long Enter would remove every row.
	document.addEventListener(
		"keydown",
		(event) => {
			if (!event.repeat) {
				pressedOn = event.target;
			} else if (event.key === "Enter" && event.target !== pressedOn) {
				event.preventDefault();
			}
		},
		listens,
	);
	const observer = new MutationObserver(() => {
		if (inCorner?.isConnected === false) {
			inCorner = undefined;
			requestAnimationFrame(() => requestAnimationFrame(returnsToThePage));
		}
		if (stop?.control.isConnected === false) {
			requestAnimationFrame(() => requestAnimationFrame(look));
		}
	});
	observer.observe(document.body, { childList: true, subtree: true });
	return () => {
		stopping.abort();
		observer.disconnect();
	};
}
