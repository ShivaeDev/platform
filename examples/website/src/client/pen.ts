import { Schema } from "effect";
import type { Touch } from "#client/chalkPointer.ts";
import { PARTS, Spot, type Strokes } from "#modules/chalk/shapes.ts";

// Where somebody is about to write, and what they have drawn there. Only they see it. `top` is `y` in thousandths of the width, like the strokes.
export const Pen = Schema.Struct({
	...Spot.fields,
	down: Schema.Boolean,
	part: Schema.Literals(PARTS),
	strokes: Schema.Array(Schema.Array(Schema.Tuple([Schema.Int, Schema.Int]))),
	top: Schema.Int,
});

const MOST_STROKES = 12;
const MOST_POINTS = 300;

function within(value: number) {
	return Math.max(0, Math.min(1000, value));
}

function isLine({ length }: (typeof Strokes.Type)[number]) {
	return length > 2;
}

// A tap is a place to write, and a longer way is a stroke. A finger that turns out to scroll the page leaves nothing behind.
export function touched(pen: typeof Pen.Type | null, part: (typeof PARTS)[number], { phase, x, y, yInPart }: Touch): typeof Pen.Type | null {
	const fresh = { down: true, part, strokes: [[[0, 0] as const]], top: y, x: within(x), y: within(yInPart) };
	if (phase === "down") {
		const continues = pen !== null && pen.part === part && pen.strokes.length > 0 && pen.strokes.length < MOST_STROKES;
		return continues ? { ...pen, down: true, strokes: [...pen.strokes, [[within(x) - pen.x, y - pen.top] as const]] } : fresh;
	}
	if (pen === null || !pen.down) {
		return pen;
	}
	const stroke = pen.strokes.at(-1) ?? [];
	const others = pen.strokes.slice(0, -1);
	if (phase === "move") {
		return stroke.length < MOST_POINTS ? { ...pen, strokes: [...others, [...stroke, [within(x) - pen.x, y - pen.top] as const]] } : pen;
	}
	if (phase === "lost") {
		return others.length === 0 ? null : { ...pen, down: false, strokes: others };
	}
	return { ...pen, down: false, strokes: isLine(stroke) ? pen.strokes : others };
}
