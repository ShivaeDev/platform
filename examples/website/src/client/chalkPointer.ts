import { Effect, Queue, Stream } from "effect";
import { Mount } from "effect/ui";
import { keepsText } from "#client/keepsText.ts";

export interface Touch {
	readonly phase: "away" | "down" | "lost" | "move" | "up";
	readonly x: number;
	readonly y: number;
	readonly yInPart: number;
}

const APART = 5;

export const ON_A_CONTROL = "a, button, form, input, pre, .back, .slate";

function touchOf(phase: Touch["phase"], { clientX, clientY }: PointerEvent, part: Element): Touch {
	const { height, left, top, width } = part.getBoundingClientRect();
	return {
		phase,
		x: Math.round(((clientX - left) / width) * 1000),
		y: Math.round(((clientY - top) / width) * 1000),
		yInPart: Math.round(((clientY - top) / height) * 1000),
	};
}

function begins({ button, target }: PointerEvent) {
	return button === 0 && target instanceof Element && target.closest(ON_A_CONTROL) === null;
}

function away(part: Element, { clientX, clientY }: PointerEvent) {
	const { bottom, left, right, top } = part.getBoundingClientRect();
	return Math.hypot(Math.max(left - clientX, 0, clientX - right), Math.max(top - clientY, 0, clientY - bottom));
}

function nearest(wall: Element, event: PointerEvent) {
	const parts = [...wall.querySelectorAll(".part:not(.flipped)")];
	return parts.toSorted((one, other) => away(one, event) - away(other, event))[0];
}

function listens(part: Element, wall: HTMLElement, report: (touch: Touch) => void) {
	const ended = new AbortController();
	const { signal } = ended;
	let last: Touch | undefined;
	function ends(phase: "lost" | "up") {
		return (event: PointerEvent) => {
			if (last !== undefined) {
				last = undefined;
				report(touchOf(phase, event, part));
			}
		};
	}
	function begin(event: PointerEvent) {
		if (!begins(event)) {
			return;
		}
		const isHere = nearest(wall, event) === part;
		const touch = touchOf(isHere ? "down" : "away", event, part);
		if (isHere) {
			wall.setPointerCapture(event.pointerId);
			last = touch;
		}
		report(touch);
	}
	function moves(event: PointerEvent) {
		if (last === undefined) {
			return;
		}
		const between = event.getCoalescedEvents();
		for (const each of between.length === 0 ? [event] : between) {
			const touch = touchOf("move", each, part);
			if (Math.hypot(touch.x - last.x, touch.y - last.y) >= APART) {
				last = touch;
				report(touch);
			}
		}
	}
	keepsText(wall, signal);
	wall.addEventListener("pointerdown", begin, { signal });
	wall.addEventListener("pointermove", moves, { signal });
	wall.addEventListener("pointerup", ends("up"), { signal });
	wall.addEventListener("pointercancel", ends("lost"), { signal });
	return ended;
}

// Where a finger or a mouse touches the page, for the part that it is next to: also in the margins, which belong to the nearest part.
export const chalkPointer = Mount.makeStream("ChalkPointer", {}, (node: Element) =>
	Stream.callback<Touch>((queue) =>
		Effect.acquireRelease(
			Effect.sync(() => {
				const [part, wall] = [node.closest(".part"), node.closest<HTMLElement>(".wall")];
				return part !== null && wall !== null ? listens(part, wall, (touch) => Queue.offerUnsafe(queue, touch)) : new AbortController();
			}),
			(ended) => Effect.sync(() => ended.abort()),
		),
	),
);
