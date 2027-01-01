import { MAX_PETALS, MAX_POINTS_PER_PETAL, type Petals } from "#modules/chalk/Flower.ts";

// A visitor draws a flower inside a ring. All lengths and coordinates here are thousandths of the ring's radius, and [0, 0] is its centre. A petal is
// one stroke of the visitor, closed or open, and the page shows every petal six times around the centre.
export type Point = readonly [number, number];
export type Petal = (typeof Petals.Type)[number];

export const EYE_RADIUS = "170";
const FLOWER_RADIUS = 1120;
const MIN_POINT_DISTANCE = 14;
const MAX_TAP_MOVEMENT = 70;
const CENTRE_TAP_RADIUS = 120;
const MIN_TAPPED_PETAL_LENGTH = 620;
const MAX_TAPPED_PETAL_LENGTH = 1000;
const TAPPED_PETAL_STEPS = 40;
const MIN_CLOSED_PETAL_LENGTH = 160;
const MAX_GAP_OF_CLOSED_PETAL = 0.75;

function distanceBetween(first: Point, second: Point) {
	return Math.hypot(first[0] - second[0], first[1] - second[1]);
}

// The nearest point on the flower: outside of it, chalk follows the edge.
export function toFlowerPoint(x: number, y: number): Point {
	const radiiFromCentre = Math.max(1, Math.hypot(x, y) / FLOWER_RADIUS);
	return [Math.round(x / radiiFromCentre), Math.round(y / radiiFromCentre)];
}

export function isClosed(points: readonly Point[]) {
	const [start, end] = [points[0], points.at(-1)];
	if (start === undefined || end === undefined) {
		return false;
	}
	const length = Math.max(...points.map((point) => distanceBetween(point, start)));
	return length > MIN_CLOSED_PETAL_LENGTH && distanceBetween(end, start) < length * MAX_GAP_OF_CLOSED_PETAL;
}

export function petalTowards([x, y]: Point): readonly Point[] {
	const tapDistance = Math.hypot(x, y);
	const direction = tapDistance < CENTRE_TAP_RADIUS ? -Math.PI / 2 : Math.atan2(y, x);
	const length = Math.min(MAX_TAPPED_PETAL_LENGTH, Math.max(MIN_TAPPED_PETAL_LENGTH, tapDistance * 1.25));
	return Array.from({ length: TAPPED_PETAL_STEPS + 1 }, (_, step) => {
		const angle = (step / TAPPED_PETAL_STEPS) * Math.PI * 2;
		const lengthwise = length * (0.56 - 0.44 * Math.cos(angle));
		const sideways = 0.27 * length * Math.sin(angle) * (0.75 + (0.5 * lengthwise) / length);
		return toFlowerPoint(
			lengthwise * Math.cos(direction) - sideways * Math.sin(direction),
			lengthwise * Math.sin(direction) + sideways * Math.cos(direction),
		);
	});
}

export function startPetal(petals: readonly Petal[], colour: Petal["colour"], at: Point): readonly Petal[] {
	const petalsToKeep = petals.slice(-(MAX_PETALS - 1));
	return [...petalsToKeep, { colour, points: [at, at] }];
}

function withoutEverySecondPoint(points: readonly Point[]) {
	return points.filter((_, index) => index % 2 === 0);
}

export function extendLastPetal(petals: readonly Petal[], at: Point): readonly Petal[] {
	const petal = petals.at(-1);
	const end = petal?.points.at(-1);
	if (petal === undefined || end === undefined || distanceBetween(at, end) < MIN_POINT_DISTANCE) {
		return petals;
	}
	const points = petal.points.length < MAX_POINTS_PER_PETAL ? petal.points : withoutEverySecondPoint(petal.points);
	return [...petals.slice(0, -1), { ...petal, points: [...points, at] }];
}

export function turnTapIntoPetal(petals: readonly Petal[]): readonly Petal[] {
	const petal = petals.at(-1);
	const start = petal?.points[0];
	if (petal === undefined || start === undefined || petal.points.some((point) => distanceBetween(point, start) > MAX_TAP_MOVEMENT)) {
		return petals;
	}
	return [...petals.slice(0, -1), { ...petal, points: petalTowards(start) }];
}
