import { distanceBetween } from "#client/pathMath.ts";

type Point = readonly [number, number];

interface Row {
	readonly centreY: number;
	readonly height: number;
	readonly index: number;
	readonly left: number;
	readonly length: number;
	readonly right: number;
}

const PHONE_LAYOUT = { rowCount: 5, rowHeight: 60 };
const COMPUTER_LAYOUT = { rowCount: 3, rowHeight: 78 };
const SHAFT_HEIGHT_PX = 24;
const SHAFT_TOP_PX = -10;
const ROW_SEGMENTS = 60;
const TURN_SEGMENTS = 16;
const WAVE_HEIGHT_PX = 5;
export const JANITOR_ROOM_WIDTH_PX = 70;

function layoutFor(width: number) {
	return width < 700 ? PHONE_LAYOUT : COMPUTER_LAYOUT;
}

function isGoingRight({ index }: Row) {
	return index % 2 === 0;
}

// A row is a little wavy, as if dug by hand, but straight at its ends, where the turns join it.
function rowPoints(row: Row): Point[] {
	return Array.from({ length: ROW_SEGMENTS + 1 }, (_, step) => {
		const fraction = step / ROW_SEGMENTS;
		const x = isGoingRight(row) ? row.left + row.length * fraction : row.right - row.length * fraction;
		const wave = Math.sin(x / 47 + row.index * 2) * Math.sin(fraction * Math.PI);
		return [x, row.centreY + WAVE_HEIGHT_PX * wave];
	});
}

function turnPoints(row: Row): Point[] {
	return Array.from({ length: TURN_SEGMENTS - 1 }, (_, step) => {
		const angle = -Math.PI / 2 + (Math.PI * (step + 1)) / TURN_SEGMENTS;
		const bulge = Math.cos(angle) * row.height * 0.45;
		const x = isGoingRight(row) ? row.right + bulge : row.left - bulge;
		return [x, row.centreY + row.height / 2 + (Math.sin(angle) * row.height) / 2];
	});
}

export function tunnelHeight(width: number) {
	const { rowCount, rowHeight } = layoutFor(width);
	return SHAFT_HEIGHT_PX + rowHeight * rowCount;
}

// The middle of the tunnel, in pixels: down a short shaft on the left and then to and fro in rows, one below the other. The number of rows is odd, so
// the last one goes right. It stops short of the edge, because the janitor's room is there.
export function tunnelPath(width: number): readonly Point[] {
	const { rowCount, rowHeight } = layoutFor(width);
	const left = rowHeight * 0.75;
	const right = width - left;
	const rows = Array.from({ length: rowCount }, (_, index) => {
		const isLast = index === rowCount - 1;
		const length = right - left - (isLast ? JANITOR_ROOM_WIDTH_PX : 0);
		const row = { centreY: SHAFT_HEIGHT_PX + rowHeight * (index + 0.5), height: rowHeight, index, left, length, right };
		return isLast ? rowPoints(row) : [...rowPoints(row), ...turnPoints(row)];
	});
	return [[left, SHAFT_TOP_PX], ...rows.flat()];
}

export function measurePath(points: readonly Point[]) {
	let length = 0;
	const distances = points.map((point, index) => {
		length += distanceBetween(points[index - 1] ?? point, point);
		return length;
	});
	function pointAt(distance: number): Point {
		let [before, after] = [0, points.length - 1];
		while (after - before > 1) {
			const middle = Math.floor((before + after) / 2);
			[before, after] = (distances[middle] ?? 0) < distance ? [middle, after] : [before, middle];
		}
		const [[fromX, fromY] = [0, 0], [toX, toY] = [0, 0]] = [points[before], points[after]];
		const [fromDistance, toDistance] = [distances[before] ?? 0, distances[after] ?? 0];
		const fraction = Math.min(1, Math.max(0, (distance - fromDistance) / (toDistance - fromDistance || 1)));
		return [fromX + (toX - fromX) * fraction, fromY + (toY - fromY) * fraction];
	}
	return { length, pointAt };
}
