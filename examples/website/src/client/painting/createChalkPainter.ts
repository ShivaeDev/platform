import { Array as Arr } from "effect";
import type { HtmlSubscription } from "effect/ui/html";
import { toCqw } from "#client/lineAnimation.ts";
import { type AnimatedMark, animationProgress, isSameMark, isSettled, resumeLength } from "#client/painting/AnimatedMark.ts";
import { createGrain } from "#client/painting/createGrain.ts";
import type { Mark } from "#client/painting/marks.ts";
import { paintedArea } from "#client/painting/paintedArea.ts";
import { paintMark } from "#client/painting/paintMark.ts";

const MAX_PIXEL_RATIO = 2;
const SHEET_WIDTH = 1000;
const PAUSE_PER_PAINTING_TIME = 2;

// Paints the lines and wiper paths of one sheet in the order in which they began. The first ones, up to the first that still changes, are
// kept on a second canvas, so a frame only copies them and paints the rest. After a slow frame it pauses to leave the browser time.
export function createChalkPainter(canvas: HTMLCanvasElement, frames: HtmlSubscription.AnimationFrames) {
	const sheet = canvas.parentElement ?? canvas;
	const context = canvas.getContext("2d");
	const cacheCanvas = document.createElement("canvas");
	const cacheContext = cacheCanvas.getContext("2d");
	const pixelRatio = Math.min(MAX_PIXEL_RATIO, window.devicePixelRatio);
	const animatedMarks = new Map<string, AnimatedMark>();
	let marks: readonly Mark[] = [];
	let cachedMarks: readonly Mark[] = [];
	let fittedLayout = "";
	let stopFrames: (() => void) | undefined;
	let pausedUntilMs = 0;
	const grain = createGrain(canvas, pixelRatio, repaintEverything);

	function startFrames() {
		stopFrames ??= frames.listen(paintFrame);
	}

	// Without a known layout the next frame sets the size of both canvases again, which empties them.
	function repaintEverything() {
		fittedLayout = "";
		startFrames();
	}

	function fitCanvases() {
		const { height, left, top, width } = paintedArea(marks);
		const scale = (sheet.clientWidth * pixelRatio) / SHEET_WIDTH;
		const layout = [height, left, top, width, scale].join(" ");
		if (layout !== fittedLayout) {
			fittedLayout = layout;
			cachedMarks = [];
			for (const element of [canvas, cacheCanvas]) {
				element.width = Math.round(width * scale);
				element.height = Math.round(height * scale);
			}
			Object.assign(canvas.style, { height: toCqw(height), left: toCqw(left), top: toCqw(top), width: toCqw(width) });
		}
		return new DOMMatrix([scale, 0, 0, scale, -left * scale, -top * scale]);
	}

	function animateMark(mark: Mark, timeMs: number): AnimatedMark {
		const previous = animatedMarks.get(mark.key);
		if (previous !== undefined && isSameMark(mark, previous.mark)) {
			return previous;
		}
		const animatedMark = {
			hasChanged: previous !== undefined,
			lengthAtStart: resumeLength(mark, previous?.mark),
			mark,
			startedAtMs: timeMs,
		};
		animatedMarks.set(mark.key, animatedMark);
		return animatedMark;
	}

	function paintMarks(target: CanvasRenderingContext2D, animated: readonly AnimatedMark[], sheetToCanvas: DOMMatrix, timeMs: number) {
		target.setTransform(sheetToCanvas);
		for (const animatedMark of animated) {
			paintMark(target, animatedMark, { grain, scale: sheetToCanvas.a }, timeMs);
		}
		target.resetTransform();
	}

	function paintFrame(timeMs: number) {
		if (context === null || cacheContext === null || timeMs < pausedUntilMs) {
			return;
		}
		const paintingStartedAtMs = frames.now();
		const sheetToCanvas = fitCanvases();
		const allMarks = marks.map((mark) => animateMark(mark, timeMs));
		const [settled, changing] = Arr.span(allMarks, (animatedMark) => isSettled(animatedMark, timeMs));
		const hasPaintedArea = canvas.width > 0 && canvas.height > 0;
		if (hasPaintedArea) {
			if (!cachedMarks.every((mark, index) => isSameMark(mark, settled[index]?.mark))) {
				cachedMarks = [];
				cacheContext.clearRect(0, 0, canvas.width, canvas.height);
			}
			paintMarks(cacheContext, settled.slice(cachedMarks.length), sheetToCanvas, timeMs);
			cachedMarks = settled.map(({ mark }) => mark);
			context.clearRect(0, 0, canvas.width, canvas.height);
			context.drawImage(cacheCanvas, 0, 0);
			paintMarks(context, changing, sheetToCanvas, timeMs);
		}
		const paintingEndedAtMs = frames.now();
		pausedUntilMs = paintingEndedAtMs + PAUSE_PER_PAINTING_TIME * (paintingEndedAtMs - paintingStartedAtMs);
		if (allMarks.every((animatedMark) => animationProgress(animatedMark, timeMs) === 1)) {
			stopFrames?.();
			stopFrames = undefined;
		}
	}

	const resizeObserver = new ResizeObserver(startFrames);
	resizeObserver.observe(sheet);
	return {
		setMarks(newMarks: readonly Mark[]) {
			marks = newMarks;
			startFrames();
		},
		stop() {
			resizeObserver.disconnect();
			stopFrames?.();
		},
	};
}
