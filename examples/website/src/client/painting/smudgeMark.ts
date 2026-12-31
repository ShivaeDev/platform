import { scratch, stamp } from "#client/painting/canvases.ts";
import { chance, seedOf } from "#client/painting/chance.ts";
import type { Mark } from "#client/painting/marks.ts";
import { stepsOn } from "#client/painting/stepsOn.ts";
import type { Way } from "#client/painting/strokeMark.ts";

// The finger works on a copy with one point for each 8 units, which is what blurs the chalk.
const FINE = 8;
const GRID = FINE * 3;
const APART = 0.2;
const FINGERS = { 1: { drag: 0.35, fresh: 0.32, wet: 1 }, 2: { drag: 0.6, fresh: 0.5, wet: 1 }, 3: { drag: 0.85, fresh: 0.74, wet: 0.92 } };

function dab(cell: number) {
	return stamp(`dab ${cell}`, cell, cell, (brush) => {
		const middle = cell / 2;
		const soft = brush.createRadialGradient(middle, middle, 0, middle, middle, middle - 0.5);
		soft.addColorStop(0, "#000");
		soft.addColorStop(0.45, "#000d");
		soft.addColorStop(1, "#0000");
		brush.fillStyle = soft;
		brush.fillRect(0, 0, cell, cell);
	});
}

function areaOf({ box }: Mark) {
	const [left, top] = [Math.floor(box.left / GRID) * GRID, Math.floor(box.top / GRID) * GRID];
	return { high: Math.ceil((box.top + box.height - top) / FINE), left, top, wide: Math.ceil((box.left + box.width - left) / FINE) };
}

function blurred(on: CanvasRenderingContext2D, { high, left, top, wide }: ReturnType<typeof areaOf>) {
	const { a, d, e, f } = on.getTransform();
	const half = scratch("half", wide * 2, high * 2);
	const low = scratch("low", wide, high);
	half?.drawImage(on.canvas, a * left + e, d * top + f, a * wide * FINE, d * high * FINE, 0, 0, wide * 2, high * 2);
	if (half) {
		low?.drawImage(half.canvas, 0, 0, wide * 2, high * 2, 0, 0, wide, high);
	}
	return low;
}

// A wet finger: at each step it lays down chalk from a little further back on its way, softly, over what is there.
export function smudgeMark(on: CanvasRenderingContext2D, mark: Mark, { to }: Way) {
	const { points, strength, width } = mark;
	const area = areaOf(mark);
	const { high, left, top, wide } = area;
	const { drag, fresh, wet } = FINGERS[strength];
	const cell = Math.ceil(width / FINE) + 2;
	const spots = stepsOn(points, width * APART, { from: 0, to }).map(
		({ x, y }) => [(x - left) / FINE - cell / 2, (y - top) / FINE - cell / 2] as const,
	);
	const low = blurred(on, area);
	const [laid, mask, tips] = [scratch("laid", wide, high), scratch("mask", wide, high), scratch("tips", cell * spots.length, cell)];
	const finger = dab(cell);
	const soft = tips?.createPattern(finger, "repeat");
	if (!(low && laid && mask && tips && soft)) {
		return;
	}
	const seed = seedOf(points);
	for (const [index] of spots.entries()) {
		const [x = 0, y = 0] = spots[Math.max(0, index - Math.round((chance(seed, index) * drag) / APART))] ?? [];
		tips.drawImage(low.canvas, x, y, cell, cell, index * cell, 0, cell, cell);
	}
	tips.globalCompositeOperation = "destination-in";
	tips.fillStyle = soft;
	tips.fillRect(0, 0, cell * spots.length, cell);
	laid.globalAlpha = fresh;
	mask.globalAlpha = fresh;
	for (const [index, [x, y]] of spots.entries()) {
		laid.globalCompositeOperation = "destination-out";
		laid.drawImage(finger, x, y);
		laid.globalCompositeOperation = "lighter";
		laid.drawImage(tips.canvas, index * cell, 0, cell, cell, x, y, cell, cell);
		mask.drawImage(finger, x, y);
	}
	on.globalCompositeOperation = "destination-out";
	on.drawImage(mask.canvas, 0, 0, wide, high, left, top, wide * FINE, high * FINE);
	on.globalCompositeOperation = "lighter";
	on.globalAlpha = wet;
	on.drawImage(laid.canvas, 0, 0, wide, high, left, top, wide * FINE, high * FINE);
}
