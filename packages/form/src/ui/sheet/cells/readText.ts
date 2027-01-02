import type { TextPlan } from "#ui/schema/Plan.ts";
import { type Cell, isMarked, shownIn, valueIn } from "#ui/sheet/Cell.ts";
import { kindOfText } from "#ui/sheet/cells/kindOf.ts";
import { readClock } from "#ui/sheet/written/readClock.ts";
import { readDay } from "#ui/sheet/written/readDay.ts";
import { readNumber } from "#ui/sheet/written/readNumber.ts";
import type { Read, Writing } from "#ui/sheet/written/Writing.ts";

export const SHARED = "This number stands once for several lines. Write it into the line that it belongs to";
const A_DAY_AT_LEAST = 10_000;
// No number, day or time is longer, and a pattern takes its time with a long text.
const LONGEST = 60;

function readNumberCell(plan: TextPlan, cell: Cell, writing: Writing): Read {
	const value = valueIn(cell);
	const shown = shownIn(cell);
	const isPercent = shown.endsWith("%");
	if (isPercent && plan.unit !== "%") {
		return { wrong: "Write it as a plain number, without the %" };
	}
	if (typeof value !== "number") {
		return readNumber(String(value), writing, plan.unit);
	}
	if (isMarked(cell) && cell.shared === true) {
		return { wrong: SHARED };
	}
	// In Excel 12% is 0.12, while a field whose unit is % takes 12.
	return isPercent ? readNumber(shown, { decimal: "." }, plan.unit) : { text: String(value) };
}

function readDayCell(value: unknown, writing: Writing): Read {
	if (typeof value !== "number") {
		return readDay(String(value), writing);
	}
	return { wrong: value > A_DAY_AT_LEAST ? "Here is a number. Format the cell as a date" : "This is no whole day. Write it as 2026-12-31" };
}

export function readText(plan: TextPlan, cell: Cell, writing: Writing): Read {
	const kind = kindOfText(plan);
	const shown = shownIn(cell);
	if (kind === "text") {
		return isMarked(cell) && cell.wrong !== undefined ? { wrong: cell.wrong } : { text: shown.replace(/^(?<day>\d{4}-\d{2}-\d{2})T/u, "$<day> ") };
	}
	if (shown.length > LONGEST) {
		return { text: shown };
	}
	if (kind === "day") {
		return readDayCell(valueIn(cell), writing);
	}
	return kind === "time" ? readClock(String(valueIn(cell))) : readNumberCell(plan, cell, writing);
}
