import { defaultsOf } from "#adapters/defaultsOf.ts";
import type { Cell } from "#ui/sheet/Cell.ts";
import { kindOf } from "#ui/sheet/cells/kindOf.ts";
import { NO, YES } from "#ui/sheet/cells/readFlag.ts";
import type { Column } from "#ui/sheet/columnsOf.ts";
import { readLine, type Wanted } from "#ui/sheet/readLine.ts";
import { type Test, testOf } from "#ui/sheet/template/testOf.ts";

const NONSENSE = "?";
const NO_ANSWERS = { decimal: undefined, first: undefined, swapped: undefined };

// Of `words` only the first `shown` are offered, and the others are taken as well.
export interface Rule {
	readonly hint: string;
	readonly isNeeded: boolean;
	readonly name: string;
	readonly shown: number;
	readonly test: Test | undefined;
	readonly words: readonly string[];
	readonly wrong: string;
}

function says({ columns, row }: Wanted, { path }: Column, cell: Cell) {
	const own = columns.filter((column) => column.path === path);
	return readLine({ columns: own, row }, { at: 1, cells: [cell], hidden: false }, { [path]: 0 }, NO_ANSWERS, defaultsOf(row.plan)).wrong[path];
}

function wordsOf({ plan, words }: Column): Pick<Rule, "shown" | "words"> {
	if (plan.kind === "flag") {
		const own = [words?.get(true) ?? "Yes", words?.get(false) ?? "No"];
		return { shown: own.length, words: [...own, ...YES, ...NO].filter((word) => word !== "") };
	}
	if (plan.kind !== "choice" && (plan.kind !== "text" || words === undefined)) {
		return { shown: 0, words: [] };
	}
	const all = plan.kind === "choice" ? plan.choices.map((choice) => words?.get(choice) ?? `${choice}`) : [...(words?.values() ?? [])];
	return { shown: all.length, words: all };
}

function takesEmails(wanted: Wanted, column: Column) {
	return says(wanted, column, "ada@example.org") === undefined && says(wanted, column, "ada.example.org") !== undefined;
}

// The words are those with which the form refuses a cell, so a template never promises something else than the app. Only a column for any text takes nonsense.
export function ruleOf(wanted: Wanted, column: Column): Rule {
	const blank = says(wanted, column, "");
	const refused = kindOf(column.plan) === "moment" ? "Write the day and the time as 2026-12-31 18:30" : says(wanted, column, NONSENSE);
	const wrong = refused ?? blank ?? "Any text";
	const isOptional = blank === undefined && !wrong.endsWith("leave it empty");
	return {
		...wordsOf(column),
		hint: isOptional ? `${wrong}, or leave it empty` : wrong,
		isNeeded: blank !== undefined,
		name: column.name,
		test: takesEmails(wanted, column) ? (cell) => `ISNUMBER(FIND("@",${cell}))` : testOf(column),
		wrong,
	};
}
