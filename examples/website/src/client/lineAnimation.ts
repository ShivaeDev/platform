import { type Box, boundingBox } from "#client/placeOnSheet.ts";
import type { Pieces } from "#modules/chalk/shapes.ts";

// A visitor's creature flies in before the line or text that it writes appears. A line is saved in pieces of half a second of drawing each. The
// janitor, a background job, removes old pieces every 2 seconds, and each removal is animated until the next one starts.
export const CREATURE_FLIGHT_MS = 900;
export const PIECE_DURATION_MS = 500;
export const SWEEP_ANIMATION_MS = 2000;

const MAX_WRITING_MS = 2600;
const MIN_WRITING_MS = 500;
const WRITING_MS_PER_POINT = 16;

export function lineWritingMs(pointCount: number) {
	return Math.min(MAX_WRITING_MS, MIN_WRITING_MS + pointCount * WRITING_MS_PER_POINT);
}

export interface WritingTiming {
	readonly startDelayMs: number;
	readonly writingMs: number;
}

const LINE_MARGIN = 8;
const SHEET_UNITS_PER_CQW = 10;

function boxWithMargin(pieces: typeof Pieces.Type): Box {
	const { height, left, top, width } = boundingBox(pieces.flat());
	return { height: height + 2 * LINE_MARGIN, left: left - LINE_MARGIN, top: top - LINE_MARGIN, width: width + 2 * LINE_MARGIN };
}

function toCqw(sheetUnits: number) {
	return `${sheetUnits / SHEET_UNITS_PER_CQW}cqw`;
}

// Places the SVG of a drawn line. Its points are thousandths of the sheet's width, counted from where the line began, so a line that goes left or up
// from there gets negative margins.
export function linePosition(pieces: typeof Pieces.Type) {
	const { left, top, width } = boxWithMargin(pieces);
	return { marginLeft: toCqw(left), marginTop: toCqw(top), width: toCqw(width) };
}

export function lineViewBox(pieces: typeof Pieces.Type) {
	const { height, left, top, width } = boxWithMargin(pieces);
	return `${left} ${top} ${width} ${height}`;
}
