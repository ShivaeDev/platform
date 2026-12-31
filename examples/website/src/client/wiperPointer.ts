import { Effect, Queue, Stream } from "effect";
import { Mount } from "effect/ui";
import { ON_A_CONTROL } from "#client/chalkPointer.ts";
import { keepsText } from "#client/keepsText.ts";

type Spot = readonly [number, number];

// Where the wiper is on each note under it, in the note's own units. `marks` are the middles of a text's letters, which only the browser knows.
export interface Swipe {
	readonly touches: readonly {
		readonly id: number;
		readonly marks: readonly Spot[];
		readonly size: number;
		readonly x: number;
		readonly y: number;
	}[];
}

const RADIUS = 24;
const STEP = 12;

function onTheWay([x, y]: Spot, [toX, toY]: Spot): Spot[] {
	const steps = Math.max(1, Math.ceil(Math.hypot(toX - x, toY - y) / STEP));
	return Array.from({ length: steps }, (_, step) => [x + ((toX - x) * (step + 1)) / steps, y + ((toY - y) * (step + 1)) / steps]);
}

function middlesOf(line: SVGTextElement): Spot[] {
	return Array.from({ length: line.getNumberOfChars() }, (_, index) => line.getExtentOfChar(index)).map(({ height, width, x, y }) => [
		x + width / 2,
		y + height / 2,
	]);
}

function touchesOf(wall: Element, [x, y]: Spot): Swipe["touches"] {
	return [...wall.querySelectorAll<HTMLElement>(".part:not(.flipped) > [data-note]")].flatMap((note) => {
		const svg = note.querySelector<SVGSVGElement>(".marks > svg");
		const box = svg?.getBoundingClientRect();
		if (!(svg && box) || x < box.left - RADIUS || x > box.right + RADIUS || y < box.top - RADIUS || y > box.bottom + RADIUS) {
			return [];
		}
		const { baseVal } = svg.viewBox;
		const scale = baseVal.width / box.width;
		return [
			{
				id: Number(note.dataset.note),
				marks: [...svg.querySelectorAll("text")].flatMap(middlesOf),
				size: Math.round(2 * RADIUS * scale),
				x: Math.round(baseVal.x + (x - box.left) * scale),
				y: Math.round(baseVal.y + (y - box.top) * scale),
			},
		];
	});
}

function listens(wall: HTMLElement, report: (swipe: Swipe) => void) {
	const ended = new AbortController();
	const { signal } = ended;
	let last: Spot | undefined;
	function lifts() {
		last = undefined;
		report({ touches: [] });
	}
	function moves({ clientX, clientY }: PointerEvent) {
		if (last !== undefined) {
			const spots = onTheWay(last, [clientX, clientY]);
			last = [clientX, clientY];
			for (const spot of spots) {
				report({ touches: touchesOf(wall, spot) });
			}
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
