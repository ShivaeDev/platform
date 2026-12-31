import { Effect, Queue, Stream } from "effect";
import { Mount } from "effect/ui";

export interface Touch {
	readonly phase: "down" | "move" | "up" | "lost";
	readonly x: number;
	readonly y: number;
	readonly yInPart: number;
}

const APART = 5;

const ON_A_CONTROL = "a, button, form, input, pre";

function touchOf(phase: Touch["phase"], { clientX, clientY }: PointerEvent, node: Element): Touch {
	const { height, left, top, width } = node.getBoundingClientRect();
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

function listens(node: HTMLElement, report: (touch: Touch) => void) {
	const ended = new AbortController();
	const { signal } = ended;
	let last: Touch | undefined;
	function ends(phase: "lost" | "up") {
		return (event: PointerEvent) => {
			if (last !== undefined) {
				last = undefined;
				report(touchOf(phase, event, node));
			}
		};
	}
	function begin(event: PointerEvent) {
		if (begins(event)) {
			node.setPointerCapture(event.pointerId);
			last = touchOf("down", event, node);
			report(last);
		}
	}
	function move(event: PointerEvent) {
		const touch = touchOf("move", event, node);
		if (last !== undefined && Math.hypot(touch.x - last.x, touch.y - last.y) >= APART) {
			last = touch;
			report(touch);
		}
	}
	node.addEventListener("pointerdown", begin, { signal });
	node.addEventListener("pointermove", move, { signal });
	node.addEventListener("pointerup", ends("up"), { signal });
	node.addEventListener("pointercancel", ends("lost"), { signal });
	return ended;
}

// Where a finger or a mouse touches a part of the page, in thousandths of its width. `yInPart` is in thousandths of its height.
export const chalkPointer = Mount.makeStream("ChalkPointer", {}, (node: HTMLElement) =>
	Stream.callback<Touch>((queue) =>
		Effect.acquireRelease(
			Effect.sync(() => listens(node, (touch) => Queue.offerUnsafe(queue, touch))),
			(ended) => Effect.sync(() => ended.abort()),
		),
	),
);
