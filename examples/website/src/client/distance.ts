type Point = readonly [number, number];

// Not `Math.hypot`, which takes many times as long, and the wiper asks for thousands of distances at a time.
export function apart([x, y]: Point, [toX, toY]: Point) {
	return Math.hypot(toX - x, toY - y);
}

function toSegment(point: Point, from: Point, to: Point) {
	const [x, y] = [to[0] - from[0], to[1] - from[1]];
	const share = ((point[0] - from[0]) * x + (point[1] - from[1]) * y) / (x * x + y * y || 1);
	const near = Math.min(1, Math.max(0, share));
	return apart(point, [from[0] + near * x, from[1] + near * y]);
}

export function isNear(point: Point, path: readonly Point[], reach: number) {
	return path.some((to, index) => toSegment(point, path[index - 1] ?? to, to) < reach);
}

export function wayOf(path: readonly Point[]) {
	return path.reduce((way, to, index) => way + apart(path[index - 1] ?? to, to), 0);
}

// Leaves out the points that lie on the way between others, which are most of them. The ends stay.
export function thinned(path: readonly Point[], slack: number): readonly Point[] {
	const [first, last] = [path[0], path.at(-1)];
	if (path.length < 3 || first === undefined || last === undefined) {
		return path;
	}
	const off = path.map((point) => toSegment(point, first, last));
	const most = Math.max(...off);
	const at = off.indexOf(most);
	return most <= slack ? [first, last] : [...thinned(path.slice(0, at + 1), slack), ...thinned(path.slice(at), slack).slice(1)];
}
