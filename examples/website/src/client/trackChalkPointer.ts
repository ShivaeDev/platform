import { DateTime, Effect, Queue, Stream } from "effect";
import { Mount } from "effect/ui";
import { coalescedEvents } from "#client/coalescedEvents.ts";
import { nearestSheet } from "#client/nearestSheet.ts";

// What the mouse or a finger did, seen from one sheet. `x` and `yInWidthUnits` are thousandths of the sheet's width, so distances are true in every
// direction; `yInHeightUnits` is thousandths of its height. The browser cancels a touch that turns out to scroll the page.
export interface ChalkTouch {
	readonly at: DateTime.Utc;
	readonly phase: "cancelled" | "down" | "downElsewhere" | "leftSheet" | "move" | "up";
	readonly x: number;
	readonly yInHeightUnits: number;
	readonly yInWidthUnits: number;
}

type UntimedTouch = Omit<ChalkTouch, "at">;

const MIN_MOVE_DISTANCE = 5;

export const CONTROL_SELECTOR = 'a, button, form, input, [contenteditable], [role="checkbox"], .note-editor, .flower-touch-area';

function touchOnSheet(phase: ChalkTouch["phase"], { clientX, clientY }: PointerEvent, sheet: Element): UntimedTouch {
	const { height, left, top, width } = sheet.getBoundingClientRect();
	return {
		phase,
		x: Math.round(((clientX - left) / width) * 1000),
		yInHeightUnits: Math.round(((clientY - top) / height) * 1000),
		yInWidthUnits: Math.round(((clientY - top) / width) * 1000),
	};
}

function canStartLine({ button, target }: PointerEvent) {
	return button === 0 && target instanceof Element && target.closest(CONTROL_SELECTOR) === null;
}

function listenToPointer(sheet: Element, chalkboard: HTMLElement, signal: AbortSignal, report: (touch: UntimedTouch) => void) {
	let previousEvent: PointerEvent | undefined;
	let lastTouch: UntimedTouch | undefined;
	let hasCrossedSheets = false;
	function startLine(event: PointerEvent) {
		const touch = touchOnSheet("down", event, sheet);
		report(touch);
		return touch;
	}
	function endLine(event: PointerEvent, phase: "cancelled" | "leftSheet" | "up") {
		if (lastTouch !== undefined) {
			lastTouch = undefined;
			report(touchOnSheet(phase, event, sheet));
		}
	}
	function pressPointer(event: PointerEvent) {
		if (!canStartLine(event)) {
			return;
		}
		previousEvent = event;
		hasCrossedSheets = false;
		if (nearestSheet(chalkboard, event) === sheet) {
			chalkboard.setPointerCapture(event.pointerId);
			lastTouch = startLine(event);
		} else {
			report(touchOnSheet("downElsewhere", event, sheet));
		}
	}
	function continueLine(event: PointerEvent, eventBefore: PointerEvent) {
		const isOnSheet = nearestSheet(chalkboard, event) === sheet;
		if (lastTouch === undefined) {
			if (!isOnSheet) {
				return;
			}
			hasCrossedSheets = true;
			lastTouch = startLine(eventBefore);
		}
		const touch = touchOnSheet("move", event, sheet);
		if (!isOnSheet || Math.hypot(touch.x - lastTouch.x, touch.yInWidthUnits - lastTouch.yInWidthUnits) >= MIN_MOVE_DISTANCE) {
			lastTouch = touch;
			report(touch);
		}
		if (!isOnSheet) {
			endLine(event, "leftSheet");
		}
	}
	function movePointer(event: PointerEvent) {
		if (previousEvent === undefined) {
			return;
		}
		for (const current of coalescedEvents(event)) {
			continueLine(current, previousEvent);
			previousEvent = current;
		}
	}
	function liftPointer(event: PointerEvent) {
		previousEvent = undefined;
		endLine(event, hasCrossedSheets ? "leftSheet" : "up");
	}
	function cancelPointer(event: PointerEvent) {
		previousEvent = undefined;
		endLine(event, "cancelled");
	}
	chalkboard.addEventListener("pointerdown", pressPointer, { signal });
	chalkboard.addEventListener("pointermove", movePointer, { signal });
	chalkboard.addEventListener("pointerup", liftPointer, { signal });
	chalkboard.addEventListener("pointercancel", cancelPointer, { signal });
}

// Every sheet has its own tracker, and all of them listen to the whole chalkboard. A line that crosses to another sheet ends on the first, and the
// tracker of the second starts one where the pointer was just before.
export const trackChalkPointer = Mount.makeStream("TrackChalkPointer", {}, (element: Element) =>
	Stream.callback<UntimedTouch>((queue) =>
		Effect.flatMap(Effect.abortSignal, (signal) =>
			Effect.sync(() => {
				const sheet = element.closest(".chalk-sheet");
				const chalkboard = element.closest<HTMLElement>(".chalkboard");
				if (sheet !== null && chalkboard !== null) {
					listenToPointer(sheet, chalkboard, signal, (touch) => Queue.offerUnsafe(queue, touch));
				}
			}),
		),
	).pipe(Stream.mapEffect((touch) => Effect.map(DateTime.now, (at): ChalkTouch => ({ ...touch, at })))),
);
