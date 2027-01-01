type Point = readonly [number, number];

export function distanceBetween([x, y]: Point, [toX, toY]: Point) {
	return Math.hypot(toX - x, toY - y);
}

export function pointBetween([x, y]: Point, [toX, toY]: Point, fraction: number): Point {
	return [x + (toX - x) * fraction, y + (toY - y) * fraction];
}

function distanceToSegment(point: Point, start: Point, end: Point) {
	const [segmentX, segmentY] = [end[0] - start[0], end[1] - start[1]];
	const squaredLength = segmentX * segmentX + segmentY * segmentY;
	const projection = ((point[0] - start[0]) * segmentX + (point[1] - start[1]) * segmentY) / (squaredLength || 1);
	const fraction = Math.min(1, Math.max(0, projection));
	return distanceBetween(point, pointBetween(start, end, fraction));
}

export function isNearPath(point: Point, path: readonly Point[], maxDistance: number) {
	return path.some((end, index) => distanceToSegment(point, path[index - 1] ?? end, end) < maxDistance);
}

export function pathLength(path: readonly Point[]) {
	return path.reduce((length, point, index) => length + distanceBetween(path[index - 1] ?? point, point), 0);
}

// The Ramer-Douglas-Peucker algorithm: it keeps both ends and leaves out the points that lie within `tolerance` of a straight line between the points
// that stay.
export function simplifyPath(path: readonly Point[], tolerance: number): readonly Point[] {
	const [first, last] = [path[0], path.at(-1)];
	if (path.length < 3 || first === undefined || last === undefined) {
		return path;
	}
	const distances = path.map((point) => distanceToSegment(point, first, last));
	const maxDistance = Math.max(...distances);
	if (maxDistance <= tolerance) {
		return [first, last];
	}
	const farthestIndex = distances.indexOf(maxDistance);
	const beforeFarthest = simplifyPath(path.slice(0, farthestIndex + 1), tolerance);
	const fromFarthest = simplifyPath(path.slice(farthestIndex), tolerance);
	return [...beforeFarthest, ...fromFarthest.slice(1)];
}
