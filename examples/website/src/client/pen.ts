import { Schema } from "effect";
import type { Touch } from "#client/chalkPointer.ts";
import { type Drawn, MOST_PIECES, type PARTS, Spot } from "#modules/chalk/shapes.ts";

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

// For a moment after a line a finger draws the next one, in any direction, instead of scrolling the page.
export const Pen = Schema.Struct({
	isWarm: Schema.Boolean,
	lines: Schema.Array(Line),
	made: Schema.Int,
	sending: Schema.NullOr(Schema.Struct({ done: Schema.Boolean, end: Schema.Int, key: Schema.Int })),
	spot: Schema.NullOr(Spot),
});

type Line = typeof Line.Type;
type Pen = typeof Pen.Type;

export const RESTS: Pen = { isWarm: false, lines: [], made: 0, sending: null, spot: null };

const MOST_POINTS = 1500;
const A_LINE = 3;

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
	return { ...pen, lines: [...pen.lines, line], made: pen.made + 1, spot: null };
}

function changed(pen: Pen, key: number, change: Partial<Line>): Pen {
	return { ...pen, lines: pen.lines.map((each) => (each.key === key ? { ...each, ...change } : each)) };
}

function without(pen: Pen, key: number): Pen {
	return { ...pen, lines: pen.lines.filter((each) => each.key !== key) };
}

function isFull({ sentUpTo, points }: Line) {
	return points.length >= MOST_POINTS || sentUpTo.length >= MOST_PIECES - 2;
}

// A tap is a place to write, and a longer way is a line. A finger that turns out to scroll the page leaves nothing behind.
export function touched(pen: Pen, chalk: { readonly colour: Line["colour"]; readonly part: (typeof PARTS)[number] }, touch: Touch): Pen {
	if (touch.phase === "away") {
		return { ...pen, spot: null };
	}
	if (touch.phase === "down") {
		return begun(pen, chalk, touch);
	}
	const line = pen.lines.find(({ down }) => down);
	if (line === undefined) {
		return pen;
	}
	const { colour, id, key, part, points, x, y } = line;
	if (touch.phase === "move") {
		const longer = changed(pen, key, { points: [...points, [touch.x - x, touch.y - line.top]] });
		return isFull(line) ? begun(changed(longer, key, { down: false }), line, touch) : longer;
	}
	const isSent = id !== null || pen.sending?.key === key;
	if (points.length >= A_LINE && (touch.phase !== "lost" || isSent)) {
		return { ...changed(pen, key, { down: false }), isWarm: true };
	}
	return { ...without(pen, key), isWarm: false, spot: touch.phase === "up" ? { colour, part, x, y } : null };
}

export function nextPiece({ lines, sending }: Pen) {
	const line = lines.find(
		(each) => !each.finished && each.points.length >= A_LINE && (!each.down || each.points.length > (each.sentUpTo.at(-1) ?? 0)),
	);
	if (sending !== null || line === undefined) {
		return undefined;
	}
	const { beganAt, colour, down, sentUpTo, id, key, part, points, x, y } = line;
	const piece: typeof Drawn.Type = { beganAt, colour, done: !down, id, part, piece: points.slice(sentUpTo.at(-1) ?? 0), x, y };
	return { piece, sending: { done: !down, end: points.length, key } };
}

export function answered(pen: Pen, id: number, arrived: readonly number[]): Pen {
	const { lines, sending } = pen;
	const kept = lines
		.filter((line) => !line.finished || line.id === null || !arrived.includes(line.id))
		.map((line) => (line.key === sending?.key ? { ...line, finished: sending.done, id, sentUpTo: [...line.sentUpTo, sending.end] } : line));
	return { ...pen, lines: kept, sending: null };
}

export function refused(pen: Pen): Pen {
	const rest = pen.sending === null ? pen : without(pen, pen.sending.key);
	return { ...rest, sending: null };
}
