import { Schema } from "effect";
import { apart } from "#client/distance.ts";
import type { Swipe } from "#client/wiperPointer.ts";
import type { Rub as Saved } from "#modules/chalk/shapes.ts";

type Point = readonly [number, number];

type Swiping = Pick<typeof Saved.Type, "strength" | "tool"> & Swipe;

// One pass of this window's wiper over a sheet, the letters that it met on the way, and what the server has of it.
export interface Pass extends Pick<typeof Saved.Type, "beganAt" | "key" | "part" | "size" | "strength" | "tool"> {
	readonly letters: Swipe["letters"];
	readonly open: boolean;
	readonly points: readonly Point[];
	readonly sent: { readonly count: number; readonly points: readonly Point[] };
}

export const Passes = Schema.Array(Schema.declare((value): value is Pass => typeof value === "object"));

const MOST_POINTS = 300;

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

function begun({ at, letters, part, size, strength, tool }: Swiping, key: string, points: readonly Point[]): Pass {
	return { beganAt: at, key, letters, open: true, part, points, sent: { count: 0, points: [] }, size, strength, tool };
}

export function lifted(passes: readonly Pass[]): readonly Pass[] {
	return passes.map((pass) => (pass.open ? { ...pass, open: false } : pass));
}

export function saved(passes: readonly Pass[]): readonly Pass[] {
	return passes.flatMap((pass) => {
		const { points } = pass.sent;
		return points.length === 0 ? [] : [{ ...pass, open: false, points, sent: { count: points.length, points } }];
	});
}

export function swiped(passes: readonly Pass[], swipe: Swiping, name: string): readonly Pass[] {
	const to = [swipe.x, swipe.y] as const;
	const pass = passes.at(-1);
	const last = pass?.points.at(-1);
	const key = `${name}-${passes.length}`;
	if (pass === undefined || last === undefined || !pass.open || pass.part !== swipe.part || pass.tool !== swipe.tool) {
		return [...lifted(passes), begun(swipe, key, [to])];
	}
	if (apart(last, to) < pass.size / 6) {
		return passes;
	}
	if (pass.tool === "wiper" ? comesBack(pass, to) : pass.points.length >= MOST_POINTS) {
		return [...lifted(passes), begun(swipe, key, [last, to])];
	}
	return [...passes.slice(0, -1), { ...pass, letters: new Map([...pass.letters, ...swipe.letters]), points: [...pass.points, to] }];
}
