export interface Point {
	readonly x: number;
	readonly y: number;
}

export type Curve = "smooth" | "step" | "straight";

export function unit(share: number) {
	return Math.round(share * 100_000) / 100;
}

function spot({ x, y }: Point) {
	return `${unit(x)},${unit(1 - y)}`;
}

function slope(from: Point, to: Point) {
	return to.x === from.x ? 0 : (to.y - from.y) / (to.x - from.x);
}

function harmonicMean(left: number, right: number) {
	return left * right > 0 ? (2 * left * right) / (left + right) : 0;
}

// The harmonic mean of the slopes on both sides, and flat at a peak, so the curve never goes higher or lower than the values.
function tangent(points: readonly Point[], index: number) {
	const [before, point, after] = [points[index - 1], points[index], points[index + 1]];
	if (point === undefined || (before === undefined && after === undefined)) {
		return 0;
	}
	const right = after && slope(point, after);
	const left = before ? slope(before, point) : (right ?? 0);
	return harmonicMean(left, right ?? left);
}

function smoothTo(points: readonly Point[], index: number) {
	const [from, to] = [points[index - 1], points[index]];
	if (from === undefined || to === undefined) {
		return "";
	}
	const third = (to.x - from.x) / 3;
	return `C${spot({ x: from.x + third, y: from.y + third * tangent(points, index - 1) })} ${spot({ x: to.x - third, y: to.y - third * tangent(points, index) })} ${spot(to)}`;
}

export function linePath(points: readonly Point[], curve: Curve = "straight") {
	return points
		.map((point, index) => {
			if (index === 0) {
				return `M${spot(point)}`;
			}
			if (curve === "smooth") {
				return smoothTo(points, index);
			}
			return curve === "step" ? `H${unit(point.x)}V${unit(1 - point.y)}` : `L${spot(point)}`;
		})
		.join("");
}

function stepsBack(points: readonly Point[]) {
	return points
		.toReversed()
		.map((point, index) => (index === 0 ? `M${spot(point)}` : `V${unit(1 - point.y)}H${unit(point.x)}`))
		.join("");
}

export function areaPath(points: readonly Point[], floor: readonly Point[], curve?: Curve) {
	const back = curve === "step" ? stepsBack(floor) : linePath(floor.toReversed(), curve);
	return points.length === 0 ? "" : `${linePath(points, curve)}L${back.slice(1)}Z`;
}

// A line without length and with a round cap is a circle that stays round in a stretched drawing.
export function dotsPath(points: readonly Point[]) {
	return points.map((point) => `M${spot(point)}h0`).join("");
}
