import { SHEET_HEIGHTS, SHEET_WIDTH } from "#client/sheetFrame.ts";
import { wrapText } from "#client/wrapText.ts";
import type { PublicNote } from "#modules/chalk/shapes.ts";

type Note = Pick<typeof PublicNote.Type, "sheet" | "pieces" | "text" | "x" | "y">;

export interface Box {
	readonly height: number;
	readonly left: number;
	readonly top: number;
	readonly width: number;
}

// The same numbers as in note.css, which sets the text.
const FONT_SIZE = (1000 * 23) / SHEET_WIDTH;
const LINE_HEIGHT_EM = 1.02;
const LETTER_WIDTH_EM = 0.52;
const SVG_UNITS_PER_EM = 100;

export function boundingBox(points: readonly (readonly [number, number])[]): Box {
	const xs = points.map(([x]) => x);
	const ys = points.map(([, y]) => y);
	const [left, top] = [Math.min(...xs), Math.min(...ys)];
	return { height: Math.max(...ys) - top, left, top, width: Math.max(...xs) - left };
}

// Where a note lies on its sheet, in thousandths of the sheet's width, so that it can be compared with the paths of the wiper. A note is saved with
// its y in thousandths of the sheet's height, and the points of a line start from its x and y. `scale` turns the units of the text's SVG into
// thousandths.
export function placeOnSheet({ sheet, pieces, text, x, y }: Note) {
	const top = (y * SHEET_HEIGHTS[sheet]) / SHEET_WIDTH;
	if (pieces !== null) {
		const box = boundingBox(pieces.flat());
		return { box: { ...box, left: box.left + x, top: box.top + top }, scale: 1, x, y: top };
	}
	const lines = wrapText(text ?? "");
	const width = Math.max(...lines.map((line) => line.length)) * LETTER_WIDTH_EM * FONT_SIZE;
	const height = lines.length * LINE_HEIGHT_EM * FONT_SIZE;
	const left = Math.min(x, 1000 - width);
	return { box: { height, left, top, width }, scale: FONT_SIZE / SVG_UNITS_PER_EM, x: left, y: top };
}
