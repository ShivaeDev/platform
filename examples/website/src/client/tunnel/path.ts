type Point = readonly [number, number];

interface Row {
	readonly far: number;
	readonly left: number;
	readonly top: number;
	readonly wide: number;
	readonly width: number;
}

const STEPS = 60;
const SHAFT = 24;
export const BURROW = 70;

// An odd number of rows, so that the tunnel always ends at the right.
function rowsOn(width: number) {
	return width < 700 ? { high: 60, rows: 5 } : { high: 78, rows: 3 };
}

export function heightOn(width: number) {
	const { high, rows } = rowsOn(width);
	return SHAFT + high * rows;
}

function row(index: number, { far, left, top, width }: Row): Point[] {
	return Array.from({ length: STEPS + 1 }, (_, step) => {
		const share = step / STEPS;
		const x = index % 2 === 0 ? left + width * share : left + far - width * share;
		return [x, top + Math.sin(x / 47 + index * 2) * 5 * Math.sin(share * Math.PI)];
	});
}

function bend(index: number, { far, left, top, wide }: Row): Point[] {
	const isRight = index % 2 === 0;
	return Array.from({ length: 15 }, (_, step) => {
		const turn = -Math.PI / 2 + (Math.PI * (step + 1)) / 16;
		const out = Math.cos(turn) * wide * 0.45;
		return [isRight ? left + far + out : left - out, top + wide / 2 + (Math.sin(turn) * wide) / 2];
	});
}

export function path(width: number): readonly Point[] {
	const { high, rows } = rowsOn(width);
	const left = high * 0.75;
	const far = width - 2 * left;
	const shaft = Array.from({ length: 6 }, (_, step): Point => [left, step * 4 - 10]);
	return [
		...shaft,
		...Array.from({ length: rows }, (_, index) => {
			const isLast = index === rows - 1;
			const now = { far, left, top: SHAFT + high * (index + 0.5), wide: high, width: isLast ? far - BURROW : far };
			return isLast ? row(index, now) : [...row(index, now), ...bend(index, now)];
		}).flat(),
	];
}

// Where somebody is who has gone so far on a way.
export function walker(points: readonly Point[]) {
	let length = 0;
	const ends = points.map((point, index) => {
		const [x, y] = points[index - 1] ?? point;
		length += Math.hypot(point[0] - x, point[1] - y);
		return length;
	});
	function at(way: number): Point {
		let [low, high] = [0, points.length - 1];
		while (high - low > 1) {
			const middle = Math.floor((low + high) / 2);
			[low, high] = (ends[middle] ?? 0) < way ? [middle, high] : [low, middle];
		}
		const [[x, y] = [0, 0], [toX, toY] = [0, 0]] = [points[low], points[high]];
		const [from, to] = [ends[low] ?? 0, ends[high] ?? 0];
		const share = Math.min(1, Math.max(0, (way - from) / (to - from || 1)));
		return [x + (toX - x) * share, y + (toY - y) * share];
	}
	return { at, length };
}
