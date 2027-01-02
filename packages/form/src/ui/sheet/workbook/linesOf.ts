import { Result } from "effect";
import { Xml } from "effect/encoding";
import { type Cell, isEmpty, shownIn } from "#ui/sheet/Cell.ts";
import { type Line, lineOf } from "#ui/sheet/Line.ts";
import { ADDS_UP } from "#ui/sheet/noRow.ts";
import { MOST_PLACES, tooLarge, type Unreadable } from "#ui/sheet/Unreadable.ts";
import { cellOf, formulaIn, type Shared } from "#ui/sheet/workbook/cellOf.ts";
import { all, broken, type Part } from "#ui/sheet/workbook/parsed.ts";
import { addsUp, placeOf } from "#ui/sheet/workbook/placeOf.ts";

const LAST_LINE = 1_048_576;
const MOST_LETTERS = 32 * 1024 * 1024;

// What the sheets read so far have filled.
export interface Filled {
	letters: number;
	places: number;
}

export function isTooMuch({ letters, places }: Filled) {
	return places > MOST_PLACES || letters > MOST_LETTERS;
}

function isTrue(attribute: string | undefined) {
	return attribute === "1" || attribute === "true";
}

function cellAt(element: Xml.Element, place: number, shared: Shared): Cell {
	const cell = cellOf(element, shared);
	return !isEmpty(cell) && addsUp(formulaIn(element).join(""), place) ? { shown: shownIn(cell), value: shownIn(cell), wrong: ADDS_UP } : cell;
}

function cellsOf(row: Xml.Element, shared: Shared, filled: Filled): readonly Cell[] | undefined {
	const cells: Cell[] = [];
	let next = 0;
	for (const element of Xml.children(row, "{*}c")) {
		const place = element.attributes.r === undefined ? next : placeOf(element.attributes.r);
		if (place < next) {
			return;
		}
		next = place + 1;
		const cell = cellAt(element, place, shared);
		if (!isEmpty(cell)) {
			cells[place] = cell;
			filled.letters += shownIn(cell).length;
		}
	}
	filled.places += cells.length;
	return cells;
}

// A file that contradicts itself is refused, since a line of it could get lost.
export function linesOf(sheet: Part, shared: Shared, filled: Filled): Result.Result<readonly Line[], Unreadable> {
	const lines: Line[] = [];
	let before = 0;
	for (const row of all(sheet, "sheetData", "row")) {
		const at = Number(row.attributes.r ?? before + 1);
		const cells = Number.isInteger(at) && at > before && at <= LAST_LINE ? cellsOf(row, shared, filled) : undefined;
		if (cells === undefined) {
			return Result.fail(broken);
		}
		if (isTooMuch(filled)) {
			return Result.fail(tooLarge);
		}
		before = at;
		lines.push(...lineOf(at, cells, isTrue(row.attributes.hidden)));
	}
	return Result.succeed(lines);
}
