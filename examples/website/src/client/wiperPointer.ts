import { Effect, Queue, Stream } from "effect";
import { Mount } from "effect/ui";
import { ON_A_CONTROL } from "#client/chalkPointer.ts";
import { keepsText } from "#client/keepsText.ts";
import type { Swipe } from "#client/rubbedBy.ts";
import { PARTS } from "#modules/chalk/shapes.ts";

type Spot = readonly [number, number];

const RADIUS = 22;
const STEP = 14;

function onTheWay([x, y]: Spot, [toX, toY]: Spot): Spot[] {
	const steps = Math.max(1, Math.ceil(Math.hypot(toX - x, toY - y) / STEP));
	return Array.from({ length: steps }, (_, step) => [x + ((toX - x) * (step + 1)) / steps, y + ((toY - y) * (step + 1)) / steps]);
}

function touches({ bottom, left, right, top }: DOMRect, spots: readonly Spot[]) {
	return spots.some(([x, y]) => x > left - RADIUS && x < right + RADIUS && y > top - RADIUS && y < bottom + RADIUS);
}

// Only the browser knows where a letter is.
function lettersIn(note: HTMLElement, spots: readonly Spot[]) {
	const words = note.querySelector(".words");
	if (words === null || !touches(words.getBoundingClientRect(), spots)) {
		return [];
	}
	const letters = [...words.querySelectorAll<HTMLElement>("[data-at]:not(.gone)")].filter((letter) => {
		const { height, left, top, width } = letter.getBoundingClientRect();
		return spots.some(([x, y]) => Math.hypot(left + width / 2 - x, top + height / 2 - y) < RADIUS);
	});
	return letters.length === 0 ? [] : [{ gone: letters.map(({ dataset }) => Number(dataset.at)), id: Number(note.dataset.note) }];
}

function swipeOf(wall: Element, spots: readonly Spot[]): Swipe {
	const parts = PARTS.flatMap((part) => {
		const node = wall.querySelector(`.part.${part}:not(.flipped)`);
		if (node === null) {
			return [];
		}
		const { height, left, top, width } = node.getBoundingClientRect();
		const scale = 1000 / width;
		return [{ part, radius: RADIUS * scale, spots: spots.map(([x, y]) => [(x - left) * scale, (y - top) * scale] as const), tall: height * scale }];
	});
	return { letters: [...wall.querySelectorAll<HTMLElement>(".part:not(.flipped) > .note")].flatMap((note) => lettersIn(note, spots)), parts };
}

function listens(wall: HTMLElement, report: (swipe: Swipe) => void) {
	const ended = new AbortController();
	const { signal } = ended;
	let last: Spot | undefined;
	function lifts() {
		last = undefined;
	}
	function moves({ clientX, clientY }: PointerEvent) {
		if (last !== undefined) {
			const spots = onTheWay(last, [clientX, clientY]);
			last = [clientX, clientY];
			report(swipeOf(wall, spots));
		}
	}
	function begin(event: PointerEvent) {
		const { button, clientX, clientY, pointerId, target } = event;
		if (button === 0 && target instanceof Element && target.closest(ON_A_CONTROL) === null) {
			wall.setPointerCapture(pointerId);
			last = [clientX, clientY];
			moves(event);
		}
	}
	keepsText(wall, signal);
	wall.addEventListener("pointerdown", begin, { signal });
	wall.addEventListener("pointermove", moves, { signal });
	wall.addEventListener("pointerup", lifts, { signal });
	wall.addEventListener("pointercancel", lifts, { signal });
	return ended;
}

export const wiperPointer = Mount.makeStream("WiperPointer", {}, (node: Element) =>
	Stream.callback<Swipe>((queue) =>
		Effect.acquireRelease(
			Effect.sync(() => {
				const wall = node.closest<HTMLElement>(".wall");
				return wall === null ? new AbortController() : listens(wall, (swipe) => Queue.offerUnsafe(queue, swipe));
			}),
			(ended) => Effect.sync(() => ended.abort()),
		),
	),
);
