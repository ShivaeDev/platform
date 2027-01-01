import { cachedCanvas, scratchContext } from "#client/painting/canvases.ts";
import type { Mark } from "#client/painting/marks.ts";
import type { VisibleRange } from "#client/painting/paintMark.ts";
import { randomFraction, seedFromFirstPoint } from "#client/painting/random.ts";
import { stepsAlong } from "#client/painting/stepsAlong.ts";

// The smudge is worked out on a small copy of the chalk. One of its pixels covers 8 units of the sheet, and that blurs the chalk.
const UNITS_PER_PIXEL = 8;
const COPY_ORIGIN_STEP = UNITS_PER_PIXEL * 3;
const DAB_SPACING_IN_WIDTHS = 0.2;
const SMUDGE_BY_STRENGTH = {
	1: { dabAlpha: 0.32, dragInWidths: 0.35, smudgeAlpha: 1 },
	2: { dabAlpha: 0.5, dragInWidths: 0.6, smudgeAlpha: 1 },
	3: { dabAlpha: 0.74, dragInWidths: 0.85, smudgeAlpha: 0.92 },
};

type DabPosition = readonly [left: number, top: number];

function softFingertip(size: number) {
	return cachedCanvas(`fingertip ${size}`, size, size, (context) => {
		const middle = size / 2;
		const softEdge = context.createRadialGradient(middle, middle, 0, middle, middle, middle - 0.5);
		softEdge.addColorStop(0, "#000");
		softEdge.addColorStop(0.45, "#000d");
		softEdge.addColorStop(1, "#0000");
		context.fillStyle = softEdge;
		context.fillRect(0, 0, size, size);
	});
}

function copiedArea({ height, left, top, width }: Mark["box"]) {
	const areaLeft = Math.floor(left / COPY_ORIGIN_STEP) * COPY_ORIGIN_STEP;
	const areaTop = Math.floor(top / COPY_ORIGIN_STEP) * COPY_ORIGIN_STEP;
	const heightPx = Math.ceil((top + height - areaTop) / UNITS_PER_PIXEL);
	const widthPx = Math.ceil((left + width - areaLeft) / UNITS_PER_PIXEL);
	return { height: heightPx * UNITS_PER_PIXEL, heightPx, left: areaLeft, top: areaTop, width: widthPx * UNITS_PER_PIXEL, widthPx };
}

function blurredCopy(context: CanvasRenderingContext2D, { height, heightPx, left, top, width, widthPx }: ReturnType<typeof copiedArea>) {
	const { a: scaleX, d: scaleY, e: originX, f: originY } = context.getTransform();
	const [doubleWidth, doubleHeight] = [widthPx * 2, heightPx * 2];
	const halfway = scratchContext("smudge halfway", doubleWidth, doubleHeight);
	const copy = scratchContext("smudge copy", widthPx, heightPx);
	if (halfway === null || copy === null) {
		return null;
	}
	const source = [scaleX * left + originX, scaleY * top + originY, scaleX * width, scaleY * height] as const;
	halfway.drawImage(context.canvas, ...source, 0, 0, doubleWidth, doubleHeight);
	copy.drawImage(halfway.canvas, 0, 0, doubleWidth, doubleHeight, 0, 0, widthPx, heightPx);
	return copy.canvas;
}

function pickUpChalk(chalk: HTMLCanvasElement, sources: readonly DabPosition[], fingertip: HTMLCanvasElement) {
	const dabSize = fingertip.width;
	const rowWidth = dabSize * sources.length;
	const dabsInRow = scratchContext("smudge dabs", rowWidth, dabSize);
	const fingertips = dabsInRow?.createPattern(fingertip, "repeat");
	if (!(dabsInRow && fingertips)) {
		return null;
	}
	for (const [index, [left, top]] of sources.entries()) {
		dabsInRow.drawImage(chalk, left, top, dabSize, dabSize, index * dabSize, 0, dabSize, dabSize);
	}
	dabsInRow.globalCompositeOperation = "destination-in";
	dabsInRow.fillStyle = fingertips;
	dabsInRow.fillRect(0, 0, rowWidth, dabSize);
	return dabsInRow.canvas;
}

// A wet finger that drags chalk along its path. Each dab replaces a part of the chalk under it with chalk from a little further back.
export function paintSmudge(context: CanvasRenderingContext2D, { box, points, strength, width }: Mark, { to }: VisibleRange) {
	const area = copiedArea(box);
	const { dabAlpha, dragInWidths, smudgeAlpha } = SMUDGE_BY_STRENGTH[strength];
	const fingertip = softFingertip(Math.ceil(width / UNITS_PER_PIXEL) + 2);
	const dabSize = fingertip.width;
	const dabs = stepsAlong(points, width * DAB_SPACING_IN_WIDTHS, { from: 0, to }).map(
		({ x, y }): DabPosition => [(x - area.left) / UNITS_PER_PIXEL - dabSize / 2, (y - area.top) / UNITS_PER_PIXEL - dabSize / 2],
	);
	const seed = seedFromFirstPoint(points);
	const sources = dabs.map((dab, index) => {
		const dabsBack = Math.round((randomFraction(seed, index) * dragInWidths) / DAB_SPACING_IN_WIDTHS);
		return dabs[Math.max(0, index - dabsBack)] ?? dab;
	});
	const chalk = blurredCopy(context, area);
	const pickedUp = chalk && pickUpChalk(chalk, sources, fingertip);
	const smudged = scratchContext("smudged chalk", area.widthPx, area.heightPx);
	const touched = scratchContext("smudge touched", area.widthPx, area.heightPx);
	if (!(pickedUp && smudged && touched)) {
		return;
	}
	smudged.globalAlpha = dabAlpha;
	touched.globalAlpha = dabAlpha;
	for (const [index, [left, top]] of dabs.entries()) {
		smudged.globalCompositeOperation = "destination-out";
		smudged.drawImage(fingertip, left, top);
		smudged.globalCompositeOperation = "lighter";
		smudged.drawImage(pickedUp, index * dabSize, 0, dabSize, dabSize, left, top, dabSize, dabSize);
		touched.drawImage(fingertip, left, top);
	}
	context.globalCompositeOperation = "destination-out";
	context.drawImage(touched.canvas, 0, 0, area.widthPx, area.heightPx, area.left, area.top, area.width, area.height);
	context.globalCompositeOperation = "lighter";
	context.globalAlpha = smudgeAlpha;
	context.drawImage(smudged.canvas, 0, 0, area.widthPx, area.heightPx, area.left, area.top, area.width, area.height);
}
