import { linesOf } from "#client/linesOf.ts";
import type { Chalk } from "#modules/chalk/shapes.ts";

type Note = Pick<typeof Chalk.Type, "part" | "strokes" | "text" | "x" | "y">;

export interface Box {
	readonly height: number;
	readonly left: number;
	readonly top: number;
	readonly width: number;
}

const LETTER = (1000 * 23) / 376;
const LINE = 1.02;

export function boxOf(points: readonly (readonly [number, number])[]): Box {
	const xs = points.map(([x]) => x);
	const ys = points.map(([, y]) => y);
	const [left, top] = [Math.min(...xs), Math.min(...ys)];
	return { height: Math.max(...ys) - top, left, top, width: Math.max(...xs) - left };
}

// Where a note lies, in thousandths of the sheet's width like the wiper. The numbers are those of board.css and note.css, which place it.
export function placeOnSheet({ part, strokes, text, x, y }: Note) {
	const top = (y * (part === "hero" || part === "diagram" ? 370 : 262)) / 376;
	if (strokes !== null) {
		const box = boxOf(strokes.flat());
		return { box: { ...box, left: box.left + x, top: box.top + top }, scale: 1, x, y: top };
	}
	const lines = linesOf(text ?? "");
	const width = Math.max(...lines.map(({ length }) => length)) * 0.52 * LETTER;
	const left = Math.min(x, 1000 - width);
	return { box: { height: lines.length * LINE * LETTER, left, top, width }, scale: LETTER / 100, x: left, y: top };
}
