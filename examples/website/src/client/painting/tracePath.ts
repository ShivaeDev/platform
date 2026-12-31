type Point = readonly [number, number];

function lengthsOf(points: readonly Point[]) {
	let way = 0;
	return points.map(([x, y], index) => {
		const [fromX, fromY] = points[index - 1] ?? [x, y];
		way += Math.hypot(x - fromX, y - fromY);
		return way;
	});
}

// The smooth line through the points, between two places on its way.
export function tracePath(points: readonly Point[], from: number, to: number) {
	const path = new Path2D();
	const ways = lengthsOf(points);
	let before: Point | undefined;
	for (const [index, [x, y]] of points.entries()) {
		const [lastX, lastY] = points[index - 1] ?? [x, y];
		const [end, start] = [ways[index] ?? 0, ways[index - 1] ?? 0];
		if (end < from) {
			continue;
		}
		const share = end > to ? (to - start) / (end - start || 1) : 1;
		const here: Point = [lastX + (x - lastX) * share, lastY + (y - lastY) * share];
		if (before === undefined) {
			path.moveTo(...here);
			path.lineTo(here[0] + 0.1, here[1]);
		} else {
			path.quadraticCurveTo(...before, (before[0] + here[0]) / 2, (before[1] + here[1]) / 2);
		}
		before = here;
		if (share < 1) {
			break;
		}
	}
	if (before !== undefined) {
		path.lineTo(...before);
	}
	return path;
}
