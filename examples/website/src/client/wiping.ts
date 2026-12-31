import type { Swipe } from "#client/wiperPointer.ts";
import type { Chalk, Rub } from "#modules/chalk/shapes.ts";

type Note = typeof Chalk.Type;
type Point = readonly [number, number];

// One pass of this window's wiper over one note, and how many of its points the server has.
export interface Pass extends Omit<typeof Rub.Type, "gone"> {
	readonly marks: readonly Point[];
	readonly open: boolean;
	readonly sent: number;
}

const RUBS_TO_NOTHING = 4;

function apart([x, y]: Point, [toX, toY]: Point) {
	return Math.hypot(toX - x, toY - y);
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

function isGone({ rubs }: Note, marks: readonly Point[]) {
	return marks.every((mark) => rubs.filter(({ points, size }) => points.some((point) => apart(point, mark) < size * 0.5)).length >= RUBS_TO_NOTHING);
}

function moved(passes: readonly Pass[], { id, marks, size, x, y }: Swipe["touches"][number], name: string): readonly Pass[] {
	const to = [x, y] as const;
	const pass = passes.find((each) => each.open && each.id === id);
	const last = pass?.points.at(-1);
	if (pass === undefined || last === undefined) {
		return [...passes, { id, key: `${name}-${passes.length}`, marks, open: true, points: [to], sent: 0, size }];
	}
	if (apart(last, to) < size / 6) {
		return passes;
	}
	if (comesBack(pass, to)) {
		const closed = passes.map((each) => (each === pass ? { ...each, open: false } : each));
		return [...closed, { id, key: `${name}-${passes.length}`, marks, open: true, points: [last, to], sent: 0, size }];
	}
	return passes.map((each) => (each === pass ? { ...each, points: [...each.points, to] } : each));
}

export function swiped(passes: readonly Pass[], notes: readonly Note[], { touches }: Swipe, name: string): readonly Pass[] {
	const on = touches.filter(({ id, marks, size, x, y }) => {
		const note = notes.find((each) => each.id === id);
		const all = note?.strokes?.flat() ?? marks;
		return note?.stage === "live" && all.some((mark) => apart(mark, [x, y]) < size);
	});
	const left: readonly Pass[] = passes.map((pass) => (pass.open && on.every(({ id }) => id !== pass.id) ? { ...pass, open: false } : pass));
	return on.reduce<readonly Pass[]>((now, touch) => moved(now, touch, name), left);
}

export function hasUnsent(passes: readonly Pass[]) {
	return passes.some(({ points, sent }) => points.length > sent);
}

export function unsent(passes: readonly Pass[], notes: readonly Note[]): readonly (typeof Rub.Type)[] {
	return passes
		.filter(({ points, sent }) => points.length > sent)
		.map(({ id, key, marks, points, sent, size }) => {
			const note = notes.find((each) => each.id === id);
			return { gone: note !== undefined && isGone(note, note.strokes?.flat() ?? marks), id, key, points: points.slice(sent), size };
		});
}
