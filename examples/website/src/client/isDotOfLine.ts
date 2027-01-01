import { boundingBox } from "#client/placeOnSheet.ts";

interface Line {
	readonly points: readonly (readonly [number, number])[];
	readonly x: number;
	readonly yInWidthUnits: number;
}

const MAX_DOT_DISTANCE = 90;

// Whether a tap belongs to the line drawn just before it, like the dot of a handwritten i. All numbers are thousandths of the sheet's width, and the
// points of a line count from where it began.
export function isDotOfLine(tap: Pick<Line, "x" | "yInWidthUnits">, previousLine: Line | undefined) {
	if (previousLine === undefined) {
		return false;
	}
	const { height, left, top, width } = boundingBox(previousLine.points);
	const x = tap.x - previousLine.x - left;
	const y = tap.yInWidthUnits - previousLine.yInWidthUnits - top;
	return x > -MAX_DOT_DISTANCE && x < width + MAX_DOT_DISTANCE && y > -MAX_DOT_DISTANCE && y < height + MAX_DOT_DISTANCE;
}
