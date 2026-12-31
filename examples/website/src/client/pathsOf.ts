import type { Strokes } from "#modules/chalk/shapes.ts";

type Point = (typeof Strokes.Type)[number][number];

function middle([x, y]: Point, [toX, toY]: Point) {
	return `${(x + toX) / 2} ${(y + toY) / 2}`;
}

// One smooth path for each piece of a line, which goes on where the piece before it ended. The wiper leaves gaps.
export function pathsOf(strokes: typeof Strokes.Type, gone: readonly number[]) {
	const points = strokes.flat();
	const isGone = new Set(gone);
	function at(index: number) {
		return isGone.has(index) ? undefined : points[index];
	}
	function curve(index: number, isFirst: boolean) {
		const [before, from, to, after] = [at(index - 2), at(index - 1), at(index), at(index + 1)];
		if (from === undefined || to === undefined) {
			return "";
		}
		const start = before === undefined ? from.join(" ") : middle(before, from);
		const moves = isFirst || before === undefined ? `M${start}` : "";
		return `${moves}Q${from.join(" ")} ${middle(from, to)}${after === undefined ? `L${to.join(" ")}` : ""}`;
	}
	let first = 0;
	return strokes.map((piece) => {
		const path = piece.map((_, index) => curve(first + index, index === 0)).join("");
		first += piece.length;
		return path;
	});
}
