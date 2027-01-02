import { type Cell, isEmpty, isMarked, shownIn } from "#ui/sheet/Cell.ts";
import type { Line } from "#ui/sheet/Line.ts";

export const ADDS_UP = "This line adds up the others";

function isSum(cell: Cell) {
	return isMarked(cell) && cell.wrong === ADDS_UP;
}

// Why a line is no row at all. In a CSV a comma that nobody quoted pushes all that follows it into the next column.
export function noRow({ cells }: Line, headings: Line | undefined, isText: boolean) {
	if (isText && headings !== undefined && cells.findLastIndex((cell) => !isEmpty(cell)) >= headings.cells.length) {
		return { cell: shownIn(cells.at(-1)), words: "This line has more cells than there are headings" };
	}
	const sum = cells.find(isSum);
	return sum === undefined ? undefined : { cell: shownIn(sum), words: ADDS_UP };
}
