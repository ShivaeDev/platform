import { Schema } from "effect";
import type { Touch } from "#client/chalkPointer.ts";
import { isDot } from "#client/isDot.ts";
import { MOST_PIECES, type PARTS, Spot } from "#modules/chalk/shapes.ts";

const Line = Schema.Struct({
	...Spot.fields,
	beganAt: Schema.DateTimeUtc,
	down: Schema.Boolean,
	finished: Schema.Boolean,
	id: Schema.NullOr(Schema.Int),
	key: Schema.Int,
	points: Schema.Array(Schema.Tuple([Schema.Int, Schema.Int])),
	sentUpTo: Schema.Array(Schema.Int),
	top: Schema.Int,
});

// The last line stays here after it is saved. For a moment the creature waits at its end, and a tap close to it is a dot.
export const Pen = Schema.Struct({
	dry: Schema.NullOr(Schema.Tuple([Schema.Int, Schema.Int])),
	isWarm: Schema.Boolean,
	lines: Schema.Array(Line),
	made: Schema.Int,
	sending: Schema.NullOr(Schema.Array(Schema.Struct({ done: Schema.Boolean, end: Schema.Int, key: Schema.Int }))),
	spot: Schema.NullOr(Spot),
});

type Line = typeof Line.Type;
type Pen = typeof Pen.Type;

export const RESTS: Pen = { dry: null, isWarm: false, lines: [], made: 0, sending: null, spot: null };

const MOST_POINTS = 1500;
export const A_LINE = 3;

function place(value: number) {
	return Math.max(-4000, Math.min(5000, value));
}

function begun(pen: Pen, { colour, part }: Pick<Line, "colour" | "part">, { at, x, y, yInPart }: Touch): Pen {
	const line = {
		beganAt: at,
		colour,
		down: true,
		finished: false,
		id: null,
		key: pen.made,
		part,
		points: [[0, 0] as const],
		sentUpTo: [],
		top: y,
		x: place(x),
		y: place(yInPart),
	};
	return { ...pen, dry: null, lines: [...pen.lines, line], made: pen.made + 1, spot: null };
}

function changed(pen: Pen, key: number, change: Partial<Line>): Pen {
	return { ...pen, lines: pen.lines.map((each) => (each.key === key ? { ...each, ...change } : each)) };
}

function without(pen: Pen, key: number): Pen {
	return { ...pen, lines: pen.lines.filter((each) => each.key !== key) };
}

export function sentOf({ sending }: Pen, key: number) {
	return sending?.find((each) => each.key === key);
}

function isFull({ sentUpTo, points }: Line) {
	return points.length >= MOST_POINTS || sentUpTo.length >= MOST_PIECES - 2;
}

function ended(pen: Pen, line: Line, phase: Touch["phase"]): Pen {
	const { colour, id, key, part, points, x, y } = line;
	const isSent = id !== null || sentOf(pen, key) !== undefined;
	if (points.length >= A_LINE && (phase !== "lost" || isSent)) {
		return { ...changed(pen, key, { down: false }), isWarm: phase !== "leaves" };
	}
	if (phase === "up" && isDot(line, pen.isWarm ? pen.lines.at(-2) : undefined)) {
		return changed(pen, key, { down: false, points: [...points, [2, 1], [0, 0]] });
	}
	return { ...without(pen, key), isWarm: false, spot: phase === "up" ? { colour, part, x, y } : null };
}

// A tap is a place to write, unless it is the dot of an i right after a line and close to it. A longer way is a line, and a finger that turns out to scroll the page leaves nothing behind.
export function touched(
	pen: Pen,
	chalk: { readonly colour: Line["colour"]; readonly isDry: boolean; readonly part: (typeof PARTS)[number] },
	touch: Touch,
): Pen {
	if (touch.phase === "away") {
		return { ...pen, dry: null, isWarm: false, spot: null };
	}
	if (chalk.isDry) {
		return touch.phase === "down" || touch.phase === "move" ? { ...pen, dry: [touch.x, touch.y] } : pen;
	}
	if (touch.phase === "down") {
		return begun(pen, chalk, touch);
	}
	const line = pen.lines.find(({ down }) => down);
	if (line === undefined) {
		return pen;
	}
	if (touch.phase === "move") {
		const { key, points, x } = line;
		const longer = changed(pen, key, { points: [...points, [touch.x - x, touch.y - line.top]] });
		return isFull(line) ? begun(changed(longer, key, { down: false }), line, touch) : longer;
	}
	return ended(pen, line, touch.phase);
}
