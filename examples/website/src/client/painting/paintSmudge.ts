import { cachedCanvas, scratchCanvas } from "#client/painting/canvases.ts";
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
	return { heightPx, left: areaLeft, top: areaTop, widthPx };
}

function blurredCopy(context: CanvasRenderingContext2D, { heightPx, left, top, widthPx }: ReturnType<typeof copiedArea>, scale: number) {
	const { e: originX, f: originY } = context.getTransform();
	const [doubleWidth, doubleHeight] = [widthPx * 2, heightPx * 2];
	const sourcePerPixel = scale * UNITS_PER_PIXEL;
	const source = [scale * left + originX, scale * top + originY, sourcePerPixel * widthPx, sourcePerPixel * heightPx] as const;
	const halfway = scratchCanvas("smudge halfway", doubleWidth, doubleHeight, (target) => {
		target.drawImage(context.canvas, ...source, 0, 0, doubleWidth, doubleHeight);
	});
	return scratchCanvas("smudge copy", widthPx, heightPx, (target) => {
		target.drawImage(halfway, 0, 0, doubleWidth, doubleHeight, 0, 0, widthPx, heightPx);
	});
}

function pickUpChalk(chalk: HTMLCanvasElement, sources: readonly DabPosition[], fingertip: HTMLCanvasElement) {
	const dabSize = fingertip.width;
	const rowWidth = dabSize * sources.length;
	return scratchCanvas("smudge dabs", rowWidth, dabSize, (row) => {
		for (const [index, [left, top]] of sources.entries()) {
			row.drawImage(chalk, left, top, dabSize, dabSize, index * dabSize, 0, dabSize, dabSize);
		}
		row.globalCompositeOperation = "destination-in";
		row.fillStyle = row.createPattern(fingertip, "repeat") ?? "#000";
		row.fillRect(0, 0, rowWidth, dabSize);
	});
}

// A wet finger that drags chalk along its path. Each dab replaces a part of the chalk under it with chalk from a little further back.
export function paintSmudge(context: CanvasRenderingContext2D, { box, points, strength, width }: Mark, { scale, to }: VisibleRange) {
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
	const pickedUp = pickUpChalk(blurredCopy(context, area, scale), sources, fingertip);
	const touched = scratchCanvas("smudge touched", area.widthPx, area.heightPx, (target) => {
		target.globalAlpha = dabAlpha;
		for (const [left, top] of dabs) {
			target.drawImage(fingertip, left, top);
		}
	});
	const smudged = scratchCanvas("smudged chalk", area.widthPx, area.heightPx, (target) => {
		target.globalAlpha = dabAlpha;
		for (const [index, [left, top]] of dabs.entries()) {
			target.globalCompositeOperation = "destination-out";
			target.drawImage(fingertip, left, top);
			target.globalCompositeOperation = "lighter";
			target.drawImage(pickedUp, index * dabSize, 0, dabSize, dabSize, left, top, dabSize, dabSize);
		}
	});
	context.translate(area.left, area.top);
	context.scale(UNITS_PER_PIXEL, UNITS_PER_PIXEL);
	context.globalCompositeOperation = "destination-out";
	context.drawImage(touched, 0, 0);
	context.globalCompositeOperation = "lighter";
	context.globalAlpha = smudgeAlpha;
	context.drawImage(smudged, 0, 0);
}
