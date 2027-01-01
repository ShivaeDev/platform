import { Effect, Queue, Schema, Stream } from "effect";
import { Mount } from "effect/ui";
import { coalescedEvents } from "#client/coalescedEvents.ts";
import { toFlowerPoint } from "#client/scenes/flower/petals.ts";

export const RingTouch = Schema.Struct({
	at: Schema.Tuple([Schema.Number, Schema.Number]),
	phase: Schema.Literals(["down", "move", "up"]),
});

const TOUCH_AREA_WIDTH = 2500;

function listenToPointer(touchArea: HTMLElement, signal: AbortSignal, report: (touch: typeof RingTouch.Type) => void) {
	function reportTouch(phase: (typeof RingTouch.Type)["phase"], { clientX, clientY }: PointerEvent) {
		const { height, left, top, width } = touchArea.getBoundingClientRect();
		const x = ((clientX - left) / width - 0.5) * TOUCH_AREA_WIDTH;
		const y = ((clientY - top) / height - 0.5) * TOUCH_AREA_WIDTH;
		report({ at: toFlowerPoint(x, y), phase });
	}
	function pressPointer(event: PointerEvent) {
		if (event.button === 0) {
			touchArea.setPointerCapture(event.pointerId);
			reportTouch("down", event);
		}
	}
	function movePointer(event: PointerEvent) {
		if (touchArea.hasPointerCapture(event.pointerId)) {
			for (const current of coalescedEvents(event)) {
				reportTouch("move", current);
			}
		}
	}
	function liftPointer(event: PointerEvent) {
		if (touchArea.hasPointerCapture(event.pointerId)) {
			reportTouch("up", event);
		}
	}
	touchArea.addEventListener("pointerdown", pressPointer, { signal });
	touchArea.addEventListener("pointermove", movePointer, { signal });
	touchArea.addEventListener("pointerup", liftPointer, { signal });
	touchArea.addEventListener("pointercancel", liftPointer, { signal });
}

// Reports how the mouse or a finger draws in the ring where the visitor's flower belongs. `at` is in thousandths of the ring's radius from its
// centre, the unit in which petals are saved. The element that takes the touches is a larger square around the ring: TOUCH_AREA_WIDTH is its width in
// that unit.
export const trackRingPointer = Mount.makeStream("TrackRingPointer", {}, (touchArea: HTMLElement) =>
	Stream.callback<typeof RingTouch.Type>((queue) =>
		Effect.flatMap(Effect.abortSignal, (signal) => Effect.sync(() => listenToPointer(touchArea, signal, (touch) => Queue.offerUnsafe(queue, touch)))),
	),
);
