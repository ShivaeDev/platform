import { DateTime, Effect, Queue, Stream } from "effect";
import { Mount } from "effect/ui";
import { nearestSheet } from "#client/nearestSheet.ts";
import { distanceBetween } from "#client/pathMath.ts";
import { CONTROL_SELECTOR } from "#client/trackChalkPointer.ts";
import { SHEETS } from "#modules/chalk/shapes.ts";

type ClientPoint = readonly [clientX: number, clientY: number];
type SheetPoint = readonly [x: number, y: number];

// One place that the wiper touches on a sheet, with its diameter as `size`, all in thousandths of the sheet's width. It brings the centres of the
// letters in the texts under it, because only the browser knows where its font puts them.
export interface WiperTouch {
	readonly at: DateTime.Utc;
	readonly letterCentresByNote: ReadonlyMap<number, readonly SheetPoint[]>;
	readonly sheet: (typeof SHEETS)[number];
	readonly size: number;
	readonly x: number;
	readonly y: number;
}

type TouchWithoutTime = Omit<WiperTouch, "at">;

const WIPER_RADIUS_PX = 24;
const MAX_STEP_PX = 12;

function stepsBetween(from: ClientPoint, to: ClientPoint): ClientPoint[] {
	const [fromX, fromY] = from;
	const [distanceX, distanceY] = [to[0] - fromX, to[1] - fromY];
	const steps = Math.max(1, Math.ceil(distanceBetween(from, to) / MAX_STEP_PX));
	return Array.from({ length: steps }, (_, index) => [fromX + (distanceX * (index + 1)) / steps, fromY + (distanceY * (index + 1)) / steps]);
}

function isUnderWiper({ bottom, left, right, top }: DOMRect, [x, y]: ClientPoint) {
	return x > left - WIPER_RADIUS_PX && x < right + WIPER_RADIUS_PX && y > top - WIPER_RADIUS_PX && y < bottom + WIPER_RADIUS_PX;
}

function toSheetPoint([clientX, clientY]: ClientPoint, { left, top, width }: DOMRect): SheetPoint {
	return [((clientX - left) / width) * 1000, ((clientY - top) / width) * 1000];
}

function letterCentres(words: SVGSVGElement, sheetBox: DOMRect): SheetPoint[] {
	const wordsBox = words.getBoundingClientRect();
	const scale = wordsBox.width / words.viewBox.baseVal.width;
	return [...words.querySelectorAll("text")].flatMap((textRow) =>
		Array.from({ length: textRow.getNumberOfChars() }, (_, index) => {
			const { height, width, x, y } = textRow.getExtentOfChar(index);
			return toSheetPoint([wordsBox.left + (x + width / 2) * scale, wordsBox.top + (y + height / 2) * scale], sheetBox);
		}),
	);
}

function noteIdOf(words: SVGSVGElement) {
	return Number(words.closest<HTMLElement>("[data-note]")?.dataset.note);
}

function touchAt(sheetElement: HTMLElement, point: ClientPoint): TouchWithoutTime | undefined {
	const sheet = SHEETS.find((name) => name === sheetElement.dataset.sheet);
	if (sheet === undefined) {
		return;
	}
	const sheetBox = sheetElement.getBoundingClientRect();
	const [x, y] = toSheetPoint(point, sheetBox);
	const touchedWords = [...sheetElement.querySelectorAll<SVGSVGElement>(".chalk-letters")].filter((words) =>
		isUnderWiper(words.getBoundingClientRect(), point),
	);
	return {
		letterCentresByNote: new Map(touchedWords.map((words) => [noteIdOf(words), letterCentres(words, sheetBox)])),
		sheet,
		size: Math.round((2 * WIPER_RADIUS_PX * 1000) / sheetBox.width),
		x: Math.round(x),
		y: Math.round(y),
	};
}

function listenToPointer(chalkboard: HTMLElement, signal: AbortSignal, report: (touch: TouchWithoutTime | undefined) => void) {
	let lastPoint: ClientPoint | undefined;
	function liftWiper() {
		lastPoint = undefined;
		report(undefined);
	}
	function moveWiper(event: PointerEvent) {
		const sheetElement = nearestSheet(chalkboard, event);
		if (lastPoint === undefined || sheetElement === undefined) {
			return;
		}
		const points = stepsBetween(lastPoint, [event.clientX, event.clientY]);
		lastPoint = [event.clientX, event.clientY];
		for (const point of points) {
			report(touchAt(sheetElement, point));
		}
	}
	function pressWiper(event: PointerEvent) {
		const { button, clientX, clientY, pointerId, target } = event;
		if (button === 0 && target instanceof Element && target.closest(CONTROL_SELECTOR) === null) {
			chalkboard.setPointerCapture(pointerId);
			lastPoint = [clientX, clientY];
			moveWiper(event);
		}
	}
	chalkboard.addEventListener("pointerdown", pressWiper, { signal });
	chalkboard.addEventListener("pointermove", moveWiper, { signal });
	chalkboard.addEventListener("pointerup", liftWiper, { signal });
	chalkboard.addEventListener("pointercancel", liftWiper, { signal });
}

// Mounted on an element of the page while the visitor has a wiping tool in hand. It emits each place that the pressed pointer passes, and `undefined`
// when the pointer is lifted.
export const trackWiperPointer = Mount.makeStream("WiperPointer", {}, (element: Element) =>
	Stream.callback<TouchWithoutTime | undefined>((queue) =>
		Effect.flatMap(Effect.abortSignal, (signal) =>
			Effect.sync(() => {
				const chalkboard = element.closest<HTMLElement>(".chalkboard");
				if (chalkboard !== null) {
					listenToPointer(chalkboard, signal, (touch) => Queue.offerUnsafe(queue, touch));
				}
			}),
		),
	).pipe(Stream.mapEffect((touch) => Effect.map(DateTime.now, (at): WiperTouch | undefined => touch && { ...touch, at }))),
);
