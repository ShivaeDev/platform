import { Result } from "effect";
import { type Cell, isMarked, shownIn, valueIn } from "#ui/sheet/Cell.ts";
import { type Line, lineOf } from "#ui/sheet/Line.ts";
import { tooLarge, type Unreadable } from "#ui/sheet/Unreadable.ts";
import { type Filled, isTooMuch } from "#ui/sheet/workbook/linesOf.ts";
import { all, type Part } from "#ui/sheet/workbook/parsed.ts";
import { spanOf } from "#ui/sheet/workbook/placeOf.ts";

function put(cells: Cell[], place: number, cell: Cell) {
	while (cells.length < place) {
		cells.push("");
	}
	cells[place] = cell;
}

function shared(cell: Cell): Cell {
	const value = valueIn(cell);
	return typeof value === "number" ? { ...(isMarked(cell) && cell), shared: true, shown: shownIn(cell), value } : cell;
}

// What stands once beside several lines is said of each of them. An amount for all of them is the amount of none, so it is marked.
export function spread(lines: readonly Line[], sheet: Part, filled: Filled): Result.Result<readonly Line[], Unreadable> {
	const spans = all(sheet, "mergeCells", "mergeCell")
		.map(({ attributes }) => spanOf(attributes.ref))
		.filter(({ first, last, place }) => last > first && place >= 0);
	if (spans.length === 0) {
		return Result.succeed(lines);
	}
	const end = lines.at(-1)?.at ?? 0;
	const byNumber = new Map(lines.map((line) => [line.at, { ...line, cells: [...line.cells] }]));
	for (const { first, last, place } of spans) {
		const top = byNumber.get(first)?.cells ?? [];
		const cell = shared(top[place] ?? "");
		if (place < top.length) {
			top[place] = cell;
		}
		for (let at = first + 1; at <= Math.min(last, end); at += 1) {
			const cells = byNumber.get(at)?.cells ?? [];
			filled.places += Math.max(1, place + 1 - cells.length);
			if (isTooMuch(filled)) {
				return Result.fail(tooLarge);
			}
			put(cells, place, cell);
		}
	}
	return Result.succeed([...byNumber.values()].flatMap(({ at, cells, hidden }) => lineOf(at, cells, hidden)));
}
