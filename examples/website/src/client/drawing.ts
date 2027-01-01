import { type Box, boxOf } from "#client/placeOnSheet.ts";
import type { Strokes } from "#modules/chalk/shapes.ts";

export const FLIGHT_MS = 900;
export const PIECE_MS = 500;
// The jobs are looked for every other second, so the janitor is at the next pieces when they go.
export const SWEEPS_MS = 2000;

export interface Timing {
	readonly starts: number;
	readonly writingMs: number;
}

function areaOf(strokes: typeof Strokes.Type): Box {
	const { height, left, top, width } = boxOf(strokes.flat());
	return { height: height + 16, left: left - 8, top: top - 8, width: width + 16 };
}

// A line may go left of or above the place where somebody began.
export function placeOf(strokes: typeof Strokes.Type) {
	const { left, top, width } = areaOf(strokes);
	return { marginLeft: `${left / 10}cqw`, marginTop: `${top / 10}cqw`, width: `${width / 10}cqw` };
}

export function viewBoxOf(strokes: typeof Strokes.Type) {
	const { height, left, top, width } = areaOf(strokes);
	return `${left} ${top} ${width} ${height}`;
}
