import { distanceBetween } from "#client/pathMath.ts";

type Point = readonly [number, number];

// Shorter than anybody can see, but enough for the canvas to paint a path of a single point as a dot.
const DOT_LENGTH = 0.1;

function middleOf([x, y]: Point, [otherX, otherY]: Point): Point {
	return [(x + otherX) / 2, (y + otherY) / 2];
}

// A smooth curve along the points, for the canvas to stroke. `from` and `to` are lengths along the path: the curve starts at the first point
// that is not before `from` and ends exactly at `to`.
export function tracePath(points: readonly Point[], { from, to }: { readonly from: number; readonly to: number }) {
	const path = new Path2D();
	let segmentStart = 0;
	let lastTraced: Point | undefined;
	for (const [index, point] of points.entries()) {
		const previous = points[index - 1] ?? point;
		const segmentLength = distanceBetween(previous, point);
		const segmentEnd = segmentStart + segmentLength;
		if (segmentEnd >= from) {
			const fraction = segmentEnd > to ? (to - segmentStart) / (segmentLength || 1) : 1;
			const end: Point = [previous[0] + (point[0] - previous[0]) * fraction, previous[1] + (point[1] - previous[1]) * fraction];
			if (lastTraced === undefined) {
				path.moveTo(...end);
				path.lineTo(end[0] + DOT_LENGTH, end[1]);
			} else {
				path.quadraticCurveTo(...lastTraced, ...middleOf(lastTraced, end));
			}
			lastTraced = end;
		}
		if (segmentEnd > to) {
			break;
		}
		segmentStart = segmentEnd;
	}
	if (lastTraced !== undefined) {
		path.lineTo(...lastTraced);
	}
	return path;
}
