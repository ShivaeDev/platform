const NEAR = 24;
const SOON = 350;
const POPUP = ".kit-popup, .kit-menu";
const EVENTS = ["pointerdown", "touchstart", "mousedown", "pointerup", "touchend", "mouseup", "click"] as const;

interface PressSeen {
	readonly at: number;
	readonly on: Element | null;
	readonly x: number;
	readonly y: number;
}

let before: PressSeen | undefined;
let listening = false;
let repeats = false;

function pressedOn(target: EventTarget | null) {
	return target instanceof Element ? (target.closest("button, a, input, select, textarea, label, [role^=menuitem]") ?? target) : null;
}

export function lastPressed() {
	return before?.on ?? null;
}

function standsAsBefore({ on, x, y }: PressSeen, next: Element | null) {
	return pressedOn(document.elementFromPoint(x, y)) === on && next?.closest(POPUP) === on?.closest(POPUP);
}

function starts({ clientX: x, clientY: y, target, timeStamp: at }: PointerEvent) {
	const on = pressedOn(target);
	const isSame = before !== undefined && at - before.at < SOON && Math.hypot(x - before.x, y - before.y) < NEAR;
	const isOfKit = (on?.closest("[class^=kit-], [class*=' kit-']") ?? null) !== null;
	repeats = before !== undefined && isSame && on !== before.on && isOfKit && !standsAsBefore(before, on);
	before = { at, on: repeats && before !== undefined ? before.on : on, x, y };
}

function hears(event: Event) {
	if (event instanceof PointerEvent && event.type === "pointerdown") {
		starts(event);
	}
	// A key that presses a button makes a click too, without a count.
	const isByKey = event instanceof MouseEvent && event.type === "click" && event.detail === 0;
	if (repeats && !isByKey) {
		event.stopImmediatePropagation();
		event.preventDefault();
	}
}

// Who presses twice where once is enough means one thing. By the second press a dialog may stand there, or the next row, and it is not for that.
// Where nothing moved and nothing opened, the second press is meant for the neighbour.
export function takesOnePress() {
	if (listening || typeof document === "undefined") {
		return;
	}
	listening = true;
	for (const name of EVENTS) {
		window.addEventListener(name, hears, { capture: true, passive: false });
	}
}
