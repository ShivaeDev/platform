import { Effect } from "effect";
import { Component, Mount } from "effect/ui";
import { nearestSheet } from "#client/nearestSheet.ts";
import { CONTROL_SELECTOR } from "#client/trackChalkPointer.ts";

function chalkboardUnder({ buttons, pointerType, target }: PointerEvent) {
	const isLiftedFinger = pointerType === "touch" && buttons === 0;
	const isOnControl = !(target instanceof Element) || target.closest(CONTROL_SELECTOR) !== null;
	return isLiftedFinger || isOnControl ? null : target.closest(".chalkboard");
}

function startFollowing(element: HTMLElement, signal: AbortSignal) {
	function hide() {
		element.dataset.pointerOver = "nothing";
	}
	function moveToPointer(event: PointerEvent) {
		const chalkboard = chalkboardUnder(event);
		if (chalkboard === null) {
			hide();
			return;
		}
		element.style.setProperty("--sheet-width", `${nearestSheet(chalkboard, event)?.clientWidth ?? 0}px`);
		element.style.translate = `${event.clientX}px ${event.clientY}px`;
		element.dataset.pointerOver = "chalkboard";
	}
	document.addEventListener("pointermove", moveToPointer, { signal });
	document.addEventListener("pointerdown", moveToPointer, { signal });
	document.addEventListener("pointerup", moveToPointer, { signal });
	document.addEventListener("pointercancel", hide, { signal });
	document.documentElement.addEventListener("pointerleave", hide, { signal });
}

// Keeps an element at the mouse or finger while that is over the chalkboard, the part of the page to draw on. It sets the position on the element
// itself, because waiting for the next render would leave it behind the pointer. CSS reads `data-pointer-over`, and `--sheet-width` for the
// region of the chalkboard (a sheet) under the pointer.
export const followPointer = Mount.make("FollowPointer", {}, (element: HTMLElement) =>
	Effect.map(Effect.abortSignal, (signal) => {
		startFollowing(element, signal);
		return Component.noop;
	}),
);
