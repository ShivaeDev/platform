import type { Plan, TextPlan } from "#ui/schema/Plan.ts";
import { type Cell, isMarked, shownIn } from "#ui/sheet/Cell.ts";
import { pick } from "#ui/sheet/cells/pick.ts";
import { readFlag } from "#ui/sheet/cells/readFlag.ts";
import { readMoment } from "#ui/sheet/cells/readMoment.ts";
import { readMoney } from "#ui/sheet/cells/readMoney.ts";
import { readSeveral } from "#ui/sheet/cells/readSeveral.ts";
import { readText } from "#ui/sheet/cells/readText.ts";
import { type Typed, typedOr } from "#ui/sheet/cells/Typed.ts";
import type { Column } from "#ui/sheet/columnsOf.ts";
import type { Writing } from "#ui/sheet/written/Writing.ts";

function readTextField(plan: TextPlan, { money, words }: Column, cell: Cell, writing: Writing): Typed {
	const shown = shownIn(cell);
	if (words !== undefined && shown !== "") {
		const found = pick(shown, [], words);
		return "wrong" in found ? found : { typed: String(found.typed) };
	}
	if (money === undefined) {
		return typedOr(readText(plan, cell, writing));
	}
	const read = readMoney(cell, writing, money.currency);
	return "wrong" in read ? read : { typed: plan.write(read.typed) };
}

function isBlankNull({ kind, nullable }: Plan) {
	return kind === "choice" || kind === "moment" || (kind === "flag" && nullable);
}

// What a person would have typed into the form's field for this cell. Anything that the cell can't say for sure is wrong, and never a guess.
export function readCell(column: Column, cell: Cell, writing: Writing, fallback: unknown): Typed {
	const { plan, words, zone } = column;
	if (isMarked(cell) && cell.value === null) {
		return { wrong: cell.wrong ?? "" };
	}
	const shown = shownIn(cell);
	if (shown === "" && (fallback !== undefined || isBlankNull(plan))) {
		return { typed: plan.kind === "text" ? plan.write(fallback) : (fallback ?? null) };
	}
	switch (plan.kind) {
		case "flag":
			return readFlag(shown, words);
		case "choice":
			return pick(shown, plan.choices, words);
		case "list":
		case "many":
			return readSeveral(plan, shown, words, writing);
		case "moment":
			return readMoment(shown, writing, zone);
		case "text":
			return readTextField(plan, column, cell, writing);
		default:
			return { typed: cell };
	}
}
