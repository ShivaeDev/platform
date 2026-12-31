import { DateTime, Effect, Queue, Stream } from "effect";
import { Mount } from "effect/ui";
import { ON_A_CONTROL } from "#client/chalkPointer.ts";
import { keepsText } from "#client/keepsText.ts";
import { nearestSheet } from "#client/nearestSheet.ts";
import { PARTS } from "#modules/chalk/shapes.ts";

type Spot = readonly [number, number];

// Where the wiper is on a sheet, in thousandths of its width. `letters` are the middles of the letters under it, which only the browser knows.
export interface Swipe {
	readonly at: DateTime.Utc;
	readonly letters: ReadonlyMap<number, readonly Spot[]>;
	readonly part: (typeof PARTS)[number];
	readonly size: number;
	readonly x: number;
	readonly y: number;
}

const RADIUS = 24;
const STEP = 12;

function onTheWay([x, y]: Spot, [toX, toY]: Spot): Spot[] {
	const steps = Math.max(1, Math.ceil(Math.hypot(toX - x, toY - y) / STEP));
	return Array.from({ length: steps }, (_, step) => [x + ((toX - x) * (step + 1)) / steps, y + ((toY - y) * (step + 1)) / steps]);
}

function isUnder({ bottom, left, right, top }: DOMRect, [x, y]: Spot) {
	return x > left - RADIUS && x < right + RADIUS && y > top - RADIUS && y < bottom + RADIUS;
}

function middlesOf(words: SVGSVGElement, sheet: DOMRect): Spot[] {
	const box = words.getBoundingClientRect();
	const scale = box.width / words.viewBox.baseVal.width;
	return [...words.querySelectorAll("text")].flatMap((line) =>
		Array.from({ length: line.getNumberOfChars() }, (_, index): Spot => {
			const { height, width, x, y } = line.getExtentOfChar(index);
			const [left, top] = [box.left + (x + width / 2) * scale, box.top + (y + height / 2) * scale];
			return [((left - sheet.left) / sheet.width) * 1000, ((top - sheet.top) / sheet.width) * 1000];
		}),
	);
}

function swipeOf(sheet: HTMLElement, spot: Spot): Omit<Swipe, "at"> | undefined {
	const part = PARTS.find((each) => each === sheet.dataset.part);
	const box = sheet.getBoundingClientRect();
	const words = [...sheet.querySelectorAll<SVGSVGElement>(".words")].filter((each) => isUnder(each.getBoundingClientRect(), spot));
	return part === undefined
		? undefined
		: {
				letters: new Map(words.map((each) => [Number(each.closest<HTMLElement>("[data-note]")?.dataset.note), middlesOf(each, box)])),
				part,
				size: Math.round((2 * RADIUS * 1000) / box.width),
				x: Math.round(((spot[0] - box.left) / box.width) * 1000),
				y: Math.round(((spot[1] - box.top) / box.width) * 1000),
			};
}

function listens(wall: HTMLElement, report: (swipe: Omit<Swipe, "at"> | undefined) => void) {
	const ended = new AbortController();
	const { signal } = ended;
	let last: Spot | undefined;
	function lifts() {
		last = undefined;
		report(undefined);
	}
	function moves(event: PointerEvent) {
		const sheet = nearestSheet(wall, event);
		if (last === undefined || sheet === undefined) {
			return;
		}
		const spots = onTheWay(last, [event.clientX, event.clientY]);
		last = [event.clientX, event.clientY];
		for (const spot of spots) {
			report(swipeOf(sheet, spot));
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
	Stream.callback<Omit<Swipe, "at"> | undefined>((queue) =>
		Effect.acquireRelease(
			Effect.sync(() => {
				const wall = node.closest<HTMLElement>(".wall");
				return wall === null ? new AbortController() : listens(wall, (swipe) => Queue.offerUnsafe(queue, swipe));
			}),
			(ended) => Effect.sync(() => ended.abort()),
		),
	).pipe(Stream.mapEffect((swipe) => Effect.map(DateTime.now, (at): Swipe | undefined => swipe && { ...swipe, at }))),
);
