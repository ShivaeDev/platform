import type { HtmlSubscription } from "effect/ui/html";
import { type AnimatedMark, animationProgress, isSameMark, isSettled, resumeLength } from "#client/painting/AnimatedMark.ts";
import { createGrain } from "#client/painting/createGrain.ts";
import type { Mark } from "#client/painting/marks.ts";
import { paintedArea } from "#client/painting/paintedArea.ts";
import { paintMark } from "#client/painting/paintMark.ts";

const MAX_PIXEL_RATIO = 2;
const SHEET_WIDTH = 1000;
const PAUSE_PER_PAINTING_TIME = 2;

function sheetLength(length: number) {
	return `${(length / SHEET_WIDTH) * 100}cqw`;
}

function clearCanvas(context: CanvasRenderingContext2D) {
	context.save();
	context.resetTransform();
	context.clearRect(0, 0, context.canvas.width, context.canvas.height);
	context.restore();
}

function copyCanvas(source: HTMLCanvasElement, context: CanvasRenderingContext2D) {
	context.save();
	context.resetTransform();
	context.globalCompositeOperation = "copy";
	context.drawImage(source, 0, 0);
	context.restore();
}

// Paints the lines and wiper paths of one sheet in the order in which they began. The first ones, up to the first that still changes, are
// kept on a second canvas, so a frame only copies them and paints the rest. After a slow frame it pauses to leave the browser time.
export function createChalkPainter(canvas: HTMLCanvasElement, frames: HtmlSubscription.AnimationFrames) {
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
		const scale = ((canvas.parentElement?.clientWidth ?? 0) * pixelRatio) / SHEET_WIDTH;
		const layout = [height, left, top, width, scale].join(" ");
		if (layout !== fittedLayout) {
			fittedLayout = layout;
			cachedMarks = [];
			for (const element of [canvas, cacheCanvas]) {
				element.width = Math.round(width * scale);
				element.height = Math.round(height * scale);
			}
			Object.assign(canvas.style, { height: sheetLength(height), left: sheetLength(left), top: sheetLength(top), width: sheetLength(width) });
		}
		for (const target of [context, cacheContext]) {
			target?.setTransform(scale, 0, 0, scale, -left * scale, -top * scale);
		}
		return scale;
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

	function cacheSettledMarks(target: CanvasRenderingContext2D, settled: readonly AnimatedMark[], timeMs: number, scale: number) {
		if (cachedMarks.length > settled.length || cachedMarks.some((mark, index) => !isSameMark(mark, settled[index]?.mark))) {
			cachedMarks = [];
			clearCanvas(target);
		}
		for (const animatedMark of settled.slice(cachedMarks.length)) {
			paintMark(target, animatedMark, { grain, scale, timeMs });
		}
		cachedMarks = settled.map(({ mark }) => mark);
	}

	function paintFrame(timeMs: number) {
		if (context === null || cacheContext === null || timeMs < pausedUntilMs) {
			return;
		}
		const paintingStartedAtMs = frames.now();
		const scale = fitCanvases();
		const allMarks = marks.map((mark) => animateMark(mark, timeMs));
		const firstUnsettled = allMarks.findIndex((animatedMark) => !isSettled(animatedMark, timeMs));
		const settledCount = firstUnsettled === -1 ? allMarks.length : firstUnsettled;
		const hasPaintedArea = cacheCanvas.width > 0 && cacheCanvas.height > 0;
		if (hasPaintedArea) {
			cacheSettledMarks(cacheContext, allMarks.slice(0, settledCount), timeMs, scale);
			copyCanvas(cacheCanvas, context);
			for (const animatedMark of allMarks.slice(settledCount)) {
				paintMark(context, animatedMark, { grain, scale, timeMs });
			}
		}
		const paintingEndedAtMs = frames.now();
		pausedUntilMs = paintingEndedAtMs + PAUSE_PER_PAINTING_TIME * (paintingEndedAtMs - paintingStartedAtMs);
		if (allMarks.every((animatedMark) => animationProgress(animatedMark, timeMs) === 1)) {
			stopFrames?.();
			stopFrames = undefined;
		}
	}

	const resizeObserver = new ResizeObserver(startFrames);
	if (canvas.parentElement !== null) {
		resizeObserver.observe(canvas.parentElement);
	}
	return {
		setMarks(newMarks: readonly Mark[]) {
			if (newMarks.length !== marks.length || newMarks.some((mark, index) => !isSameMark(mark, marks[index]))) {
				marks = newMarks;
				startFrames();
			}
		},
		stop() {
			resizeObserver.disconnect();
			stopFrames?.();
		},
	};
}
