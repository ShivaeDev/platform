import type { Held } from "#client/tools/toolbox.ts";
import { MOST_PETAL_POINTS, MOST_PETALS, type Petals } from "#modules/chalk/Flower.ts";

export type Point = readonly [number, number];
export type Petal = (typeof Petals.Type)[number];

const RIM = 1120;
const APART = 14;
const A_LINE = 70;

function reach(point: Point, from: Point) {
	return Math.hypot(point[0] - from[0], point[1] - from[1]);
}

// Chalk stays on the flower: a line that wants out runs along the rim.
export function onFlower(x: number, y: number): Point {
	const over = Math.max(1, Math.hypot(x, y) / RIM);
	return [Math.round(x / over), Math.round(y / over)];
}

export function isClosed(points: readonly Point[]) {
	const [first, last] = [points[0], points.at(-1)];
	if (first === undefined || last === undefined) {
		return false;
	}
	const far = Math.max(...points.map((point) => reach(point, first)));
	return far > 160 && reach(last, first) < far * 0.75;
}

export function petalTowards([x, y]: Point): readonly Point[] {
	const tapped = Math.hypot(x, y);
	const way = tapped < 120 ? -Math.PI / 2 : Math.atan2(y, x);
	const long = Math.min(1000, Math.max(620, tapped * 1.25));
	return Array.from({ length: 41 }, (_, index) => {
		const turn = (index / 40) * Math.PI * 2;
		const along = long * (0.56 - 0.44 * Math.cos(turn));
		const aside = 0.27 * long * Math.sin(turn) * (0.75 + (0.5 * along) / long);
		return onFlower(along * Math.cos(way) - aside * Math.sin(way), along * Math.sin(way) + aside * Math.cos(way));
	});
}

export function begun(petals: readonly Petal[], colour: Held["colour"], at: Point): readonly Petal[] {
	return [...petals.slice(1 - MOST_PETALS), { colour, points: [at, at] }];
}

// A line that has all the points that can be saved goes on with every second one of them.
export function longer(petals: readonly Petal[], at: Point): readonly Petal[] {
	const petal = petals.at(-1);
	const last = petal?.points.at(-1);
	if (petal === undefined || last === undefined || reach(at, last) < APART) {
		return petals;
	}
	const points = petal.points.length < MOST_PETAL_POINTS ? petal.points : petal.points.filter((_, index) => index % 2 === 0);
	return [...petals.slice(0, -1), { ...petal, points: [...points, at] }];
}

export function finished(petals: readonly Petal[]): readonly Petal[] {
	const petal = petals.at(-1);
	const first = petal?.points[0];
	if (petal === undefined || first === undefined || petal.points.some((point) => reach(point, first) > A_LINE)) {
		return petals;
	}
	return [...petals.slice(0, -1), { ...petal, points: petalTowards(first) }];
}
