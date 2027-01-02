import { Equal, MutableHashSet } from "effect";
import type { RowsPlan, Values } from "#ui/schema/Plan.ts";
import { markOf } from "#ui/schema/takenTwice.ts";
import { valuesIn } from "#ui/schema/valuesIn.ts";

interface Asked {
	readonly names: readonly string[];
	readonly own: number;
}

export function withAt(values: Values, names: readonly string[], value: unknown): Values {
	const [name = ""] = names;
	return { ...values, [name]: names.length < 2 ? value : withAt(valuesIn(values[name]) ?? {}, names.slice(1), value) };
}

// The rows of a list with what tells them apart, once for all its rows, because each of them asks about each choice for every letter.
export function markedRows({ table, unique }: Pick<RowsPlan, "table" | "unique">, rows: readonly unknown[]) {
	const checks = unique.map((check) => {
		const marks = rows.map((row) => markOf(check, row));
		return { all: MutableHashSet.fromIterable(marks.filter((mark) => mark !== undefined)), check, marks };
	});
	return { checks, isTable: table !== undefined, rows };
}
export type Marked = ReturnType<typeof markedRows>;

// Which of these values would make the row `own` say again what another one says. A table is full once every key is there. What a new
// row of a list may say can depend on its other answers, such as the people of a team, so a list never is.
export function takenAmong({ checks, isTable, rows }: Marked, { names, own }: Asked, values: readonly unknown[]) {
	const mine = valuesIn(rows[own]) ?? {};
	const taken = values.filter((value) => {
		const row = withAt(mine, names, value);
		return checks.some(({ all, check, marks }) => {
			const mark = markOf(check, row);
			return MutableHashSet.has(all, mark) && !Equal.equals(mark, marks[own]);
		});
	});
	const isFull =
		isTable
		&& values.length > 0
		&& values.every((value) => checks.some(({ all, check }) => MutableHashSet.has(all, markOf(check, withAt({}, names, value)))));
	return { isFull, taken: new Set(taken) };
}
