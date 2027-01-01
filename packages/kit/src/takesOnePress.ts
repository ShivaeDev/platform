const NEAR = 24;
const SOON = 350;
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

function starts({ clientX: x, clientY: y, target, timeStamp: at }: PointerEvent) {
	const on = pressedOn(target);
	const isSame = before !== undefined && at - before.at < SOON && Math.hypot(x - before.x, y - before.y) < NEAR;
	repeats = isSame && on !== before?.on && (on?.closest("[class^=kit-], [class*=' kit-']") ?? null) !== null;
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
export function takesOnePress() {
	if (listening || typeof document === "undefined") {
		return;
	}
	listening = true;
	for (const name of EVENTS) {
		window.addEventListener(name, hears, { capture: true, passive: false });
	}
}
