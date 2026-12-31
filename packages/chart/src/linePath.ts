export interface Point {
	readonly x: number;
	readonly y: number;
}

function unit(share: number) {
	return Math.round(share * 100_000) / 100;
}

function spot({ x, y }: Point) {
	return `${unit(x)},${unit(1 - y)}`;
}

export function linePath(points: readonly Point[], step = false) {
	return points
		.map((point, index) => {
			if (index === 0) {
				return `M${spot(point)}`;
			}
			return step ? `H${unit(point.x)}V${unit(1 - point.y)}` : `L${spot(point)}`;
		})
		.join("");
}

export function areaPath(points: readonly Point[], floor: readonly Point[]) {
	return points.length === 0 ? "" : `${linePath(points)}L${linePath(floor.toReversed()).slice(1)}Z`;
}

// A line without length and with a round cap is a circle that stays round in a stretched drawing.
export function dotsPath(points: readonly Point[]) {
	return points.map((point) => `M${spot(point)}h0`).join("");
}
