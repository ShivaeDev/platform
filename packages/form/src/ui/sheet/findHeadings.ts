import { shownIn } from "#ui/sheet/Cell.ts";
import type { Column } from "#ui/sheet/columnsOf.ts";
import type { Line, Sheet } from "#ui/sheet/Line.ts";
import { type Places, placesIn } from "#ui/sheet/places.ts";

export const FIRST_LINES = 30;
export const NO_HEADINGS = -1;
// A remark beside one line, or a column without a name, makes a line wider than the headings.
const WIDE_ENOUGH = 0.6;

export interface Headings {
	readonly head: number;
	readonly places: Places;
}

export function headingsAt(lines: readonly Line[], columns: readonly Column[], head: number): Headings {
	return { head, places: placesIn(lines[head], columns) };
}

function most<A extends Headings>(all: readonly A[], none: A) {
	function count({ places }: Headings) {
		return Object.keys(places).length;
	}
	return all.reduce((best, each) => (count(each) > count(best) ? each : best), none);
}

// Banks write who they are above the headings, so the line that holds the most of ours is the one with the headings. Without any it is the widest.
export function findHeadings(lines: readonly Line[], columns: readonly Column[]): Headings {
	const first = lines.slice(0, FIRST_LINES);
	const widths = first.map(({ cells }) => cells.filter((cell) => shownIn(cell) !== "").length);
	const widest = widths.findIndex((width) => width >= WIDE_ENOUGH * Math.max(...widths));
	return most(
		first.map((_, head) => headingsAt(lines, columns, head)),
		{ head: Math.max(0, widest), places: {} },
	);
}

export function findSheet(sheets: readonly Sheet[], columns: readonly Column[]) {
	const all = sheets.map(({ lines }, sheet) => ({ ...findHeadings(lines, columns), sheet }));
	return most(all, all[0] ?? { head: 0, places: {}, sheet: 0 });
}
