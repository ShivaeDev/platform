import { distanceBetween } from "#client/pathMath.ts";

type Point = readonly [number, number];

interface Row {
	readonly centreY: number;
	readonly fromX: number;
	readonly index: number;
	readonly toX: number;
}

const PHONE_LAYOUT = { rowCount: 5, rowHeight: 60 };
const COMPUTER_LAYOUT = { rowCount: 3, rowHeight: 78 };
const SHAFT_HEIGHT_PX = 24;
const SHAFT_TOP_PX = -10;
const ROW_SEGMENTS = 60;
const TURN_SEGMENTS = 16;
const WAVE_HEIGHT_PX = 5;
export const JANITOR_ROOM_WIDTH_PX = 70;

// A row is a little wavy, as if dug by hand, but straight at its ends, where the turns join it.
function rowPoints({ centreY, fromX, index, toX }: Row): Point[] {
	return Array.from({ length: ROW_SEGMENTS + 1 }, (_, step) => {
		const fraction = step / ROW_SEGMENTS;
		const x = fromX + (toX - fromX) * fraction;
		const wave = Math.sin(x / 47 + index * 2) * Math.sin(fraction * Math.PI);
		return [x, centreY + WAVE_HEIGHT_PX * wave];
	});
}

function turnPoints({ centreY, fromX, toX }: Row, rowHeight: number): Point[] {
	return Array.from({ length: TURN_SEGMENTS - 1 }, (_, step) => {
		const angle = -Math.PI / 2 + (Math.PI * (step + 1)) / TURN_SEGMENTS;
		const bulge = Math.cos(angle) * rowHeight * 0.45;
		return [toX + Math.sign(toX - fromX) * bulge, centreY + (rowHeight / 2) * (1 + Math.sin(angle))];
	});
}

// The middle of the tunnel, in pixels: down a short shaft on the left and then to and fro in rows, one below the other. The number of rows is odd, so
// the last one goes right. It stops short of the edge, because the janitor's room is there.
export function tunnelPath(width: number) {
	const { rowCount, rowHeight } = width < 700 ? PHONE_LAYOUT : COMPUTER_LAYOUT;
	const left = rowHeight * 0.75;
	const right = width - left;
	const rows = Array.from({ length: rowCount }, (_, index) => {
		const centreY = SHAFT_HEIGHT_PX + rowHeight * (index + 0.5);
		if (index === rowCount - 1) {
			return rowPoints({ centreY, fromX: left, index, toX: right - JANITOR_ROOM_WIDTH_PX });
		}
		const row = index % 2 === 0 ? { centreY, fromX: left, index, toX: right } : { centreY, fromX: right, index, toX: left };
		return [...rowPoints(row), ...turnPoints(row, rowHeight)];
	});
	const points: readonly Point[] = [[left, SHAFT_TOP_PX], ...rows.flat()];
	return { height: SHAFT_HEIGHT_PX + rowHeight * rowCount, points };
}

export function measurePath(points: readonly Point[]) {
	let length = 0;
	const distances = points.map((point, index) => {
		length += distanceBetween(points[index - 1] ?? point, point);
		return length;
	});
	function pointAt(distance: number): Point {
		const index = Math.max(
			0,
			distances.findLastIndex((distanceOfPoint) => distanceOfPoint < distance),
		);
		const from = points[index] ?? [0, 0];
		const to = points[index + 1] ?? from;
		const fraction = Math.max(0, distance - (distances[index] ?? 0)) / (distanceBetween(from, to) || 1);
		return [from[0] + (to[0] - from[0]) * fraction, from[1] + (to[1] - from[1]) * fraction];
	}
	return { length, pointAt };
}
