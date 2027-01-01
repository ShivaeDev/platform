import { Effect, Queue, Stream } from "effect";
import { Mount } from "effect/ui";
import { onFlower, type Point } from "#client/scenes/flower/petals.ts";

interface RingTouch {
	readonly at: Point;
	readonly phase: "down" | "move" | "up";
}

// The box that takes the touches is this many times as wide as half of the ring, in thousandths.
const WIDE = 2500;

function listens(node: HTMLElement, report: (touch: RingTouch) => void) {
	const ended = new AbortController();
	const { signal } = ended;
	let isDown = false;
	function tells(phase: RingTouch["phase"], { clientX, clientY }: PointerEvent) {
		const { height, left, top, width } = node.getBoundingClientRect();
		report({ at: onFlower(((clientX - left) / width - 0.5) * WIDE, ((clientY - top) / height - 0.5) * WIDE), phase });
	}
	function lifts(event: PointerEvent) {
		if (isDown) {
			isDown = false;
			tells("up", event);
		}
	}
	node.addEventListener(
		"pointerdown",
		(event) => {
			if (event.button === 0) {
				isDown = true;
				node.setPointerCapture(event.pointerId);
				tells("down", event);
			}
		},
		{ signal },
	);
	node.addEventListener(
		"pointermove",
		(event) => {
			const between = isDown ? event.getCoalescedEvents() : [];
			for (const each of isDown && between.length === 0 ? [event] : between) {
				tells("move", each);
			}
		},
		{ signal },
	);
	node.addEventListener("pointerup", lifts, { signal });
	node.addEventListener("pointercancel", lifts, { signal });
	return ended;
}

export const ringPointer = Mount.makeStream("RingPointer", {}, (node: HTMLElement) =>
	Stream.callback<RingTouch>((queue) =>
		Effect.acquireRelease(
			Effect.sync(() => listens(node, (touch) => Queue.offerUnsafe(queue, touch))),
			(ended) => Effect.sync(() => ended.abort()),
		),
	),
);
