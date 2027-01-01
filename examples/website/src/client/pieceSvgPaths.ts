import type { Pieces } from "#modules/chalk/shapes.ts";

type Point = (typeof Pieces.Type)[number][number];

function midpoint([x, y]: Point, [toX, toY]: Point) {
	return `${(x + toX) / 2} ${(y + toY) / 2}`;
}

// One SVG path for each piece of a drawn line. To look smooth, the line curves from midpoint to midpoint with its points as control points, and each
// piece starts where the one before it ended.
export function pieceSvgPaths(pieces: typeof Pieces.Type) {
	const points = pieces.flat();
	function curveAround(controlIndex: number, isPieceStart: boolean) {
		const [before, control, after] = [points[controlIndex - 1], points[controlIndex], points[controlIndex + 1]];
		if (control === undefined || after === undefined) {
			return "";
		}
		const start = before === undefined ? control.join(" ") : midpoint(before, control);
		const moveToStart = isPieceStart || before === undefined ? `M${start}` : "";
		const isLineEnd = controlIndex + 2 === points.length;
		const lineToEnd = isLineEnd ? `L${after.join(" ")}` : "";
		return `${moveToStart}Q${control.join(" ")} ${midpoint(control, after)}${lineToEnd}`;
	}
	let pieceStartIndex = 0;
	return pieces.map((piece) => {
		const firstControlIndex = pieceStartIndex - 1;
		pieceStartIndex += piece.length;
		return piece.map((_, index) => curveAround(firstControlIndex + index, index === 0)).join("");
	});
}
