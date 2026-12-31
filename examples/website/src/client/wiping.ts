import { apart } from "#client/distance.ts";
import type { Swipe } from "#client/wiperPointer.ts";
import type { Rub as Saved } from "#modules/chalk/shapes.ts";

type Point = readonly [number, number];

// One pass of this window's wiper over a sheet, the chalk that it touched on the way, and what the server has of it.
export interface Pass extends Pick<typeof Saved.Type, "key" | "part" | "size"> {
	readonly open: boolean;
	readonly over: ReadonlyMap<number, readonly Point[]>;
	readonly points: readonly Point[];
	readonly sent: { readonly count: number; readonly points: readonly Point[] };
}

// Rubbing back and forth, or around in a circle, counts again each time that the wiper comes back to where it was.
function comesBack({ points, size }: Pass, to: Point) {
	let way = 0;
	let last = to;
	for (const point of points.toReversed()) {
		way += apart(last, point);
		last = point;
		if (way > size * 1.5 && apart(point, to) < size * 0.5) {
			return true;
		}
	}
	return false;
}

function begun({ part, size }: Swipe, key: string, points: readonly Point[]): Pass {
	return { key, open: true, over: new Map(), part, points, sent: { count: 0, points: [] }, size };
}

function touching(pass: Pass, { size, x, y }: Swipe, marks: Pass["over"]): Pass {
	const over = [...marks].filter(([id, points]) => !pass.over.has(id) && points.some((point) => apart(point, [x, y]) < size));
	return over.length === 0 ? pass : { ...pass, over: new Map([...pass.over, ...over]) };
}

export function lifted(passes: readonly Pass[]): readonly Pass[] {
	return passes.map((pass) => (pass.open ? { ...pass, open: false } : pass));
}

export function swiped(passes: readonly Pass[], swipe: Swipe, marks: Pass["over"], name: string): readonly Pass[] {
	const to = [swipe.x, swipe.y] as const;
	const pass = passes.at(-1);
	const last = pass?.points.at(-1);
	const key = `${name}-${passes.length}`;
	if (pass === undefined || last === undefined || !pass.open || pass.part !== swipe.part) {
		return [...lifted(passes), touching(begun(swipe, key, [to]), swipe, marks)];
	}
	if (apart(last, to) < pass.size / 6) {
		return passes;
	}
	if (comesBack(pass, to)) {
		return [...lifted(passes), touching(begun(swipe, key, [last, to]), swipe, marks)];
	}
	return [...passes.slice(0, -1), touching({ ...pass, points: [...pass.points, to] }, swipe, marks)];
}
