import type { Values } from "#ui/schema/Plan.ts";
import { readPlan } from "#ui/schema/readPlan.ts";
import { type Cell, shownIn } from "#ui/sheet/Cell.ts";
import { kindOf } from "#ui/sheet/cells/kindOf.ts";
import type { Column } from "#ui/sheet/columnsOf.ts";
import type { Line } from "#ui/sheet/Line.ts";
import { NOT_HERE, type Places } from "#ui/sheet/places.ts";
import { readCell } from "#ui/sheet/readCell.ts";
import type { RowPlan } from "#ui/sheet/rowPlan.ts";
import { hasTime } from "#ui/sheet/written/readDay.ts";
import type { Writing } from "#ui/sheet/written/Writing.ts";

// What the form wants of a file.
export interface Wanted {
	readonly columns: readonly Column[];
	readonly row: RowPlan;
}

export type Unclear = Partial<Record<keyof Writing, string>>;

interface LineRead {
	readonly input: Values;
	readonly timesLeft: readonly string[];
	readonly unclear: Unclear;
	readonly wrong: Readonly<Record<string, string>>;
}

export function cellAt({ cells }: Line, places: Places, { path }: Column): Cell {
	return cells[places[path] ?? NOT_HERE] ?? "";
}

export function readLine({ columns, row: { accepts, plan } }: Wanted, line: Line, places: Places, writing: Writing, defaults: Values): LineRead {
	const typed: Record<string, unknown> = {};
	const unclear: Unclear = {};
	const wrong: Record<string, string> = {};
	const timesLeft: string[] = [];
	// The command sees a field that is not there, and can tell it from one that somebody emptied.
	for (const column of columns.filter((each) => !each.plan.optional || (places[each.path] ?? NOT_HERE) >= 0)) {
		const cell = cellAt(line, places, column);
		const read = readCell(column, cell, writing, defaults[column.path]);
		if ("typed" in read) {
			typed[column.path] = read.typed;
		} else {
			wrong[column.path] = read.wrong;
			if (read.unclear !== undefined && writing[read.unclear] === undefined) {
				unclear[read.unclear] ??= shownIn(cell);
			}
		}
		if ("typed" in read && kindOf(column.plan) === "day" && hasTime(shownIn(cell))) {
			timesLeft.push(column.name);
		}
	}
	const found = readPlan(plan, { base: defaults, defaults, typed }, accepts);
	return { input: found.input, timesLeft, unclear, wrong: { ...found.wrong, ...wrong } };
}
