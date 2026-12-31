import type { ReadColumn } from "#readColumns.ts";
import { wordsOf } from "#readColumns.ts";
import type { TableState } from "#TableState.ts";

const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: "base" });

function compare(left: unknown, right: unknown) {
	if (typeof left === "string" && typeof right === "string") {
		return collator.compare(left, right);
	}
	return Number(left) - Number(right);
}

function sortedBy(rows: readonly object[], value: (row: object) => unknown, way: "down" | "up") {
	const sign = way === "down" ? -1 : 1;
	const known = rows.map((row) => ({ row, value: value(row) ?? undefined }));
	const missing = known.filter((each) => each.value === undefined);
	const present = known.filter((each) => each.value !== undefined).sort((left, right) => sign * compare(left.value, right.value));
	return [...present, ...missing].map(({ row }) => row);
}

export function sorts<M>({ look, value }: ReadColumn<M>, rows: readonly object[]) {
	return look.sorts ?? rows.some((row) => ["bigint", "boolean", "number", "string"].includes(typeof value(row)) || value(row) instanceof Date);
}

export function arrange<M>(rows: readonly object[], columns: readonly ReadColumn<M>[], { filters, search, sort }: typeof TableState.Type) {
	const words = search.trim().toLowerCase();
	const picked = columns.filter(({ name }) => (filters[name]?.length ?? 0) > 0);
	const matching = rows.filter(
		(row) =>
			picked.every((column) => filters[column.name]?.includes(wordsOf(column, row)))
			&& (words === "" || columns.some((column) => wordsOf(column, row).toLowerCase().includes(words))),
	);
	const by = columns.find(({ name }) => name === sort?.name);
	return sort === null || by === undefined ? matching : sortedBy(matching, by.value, sort.way);
}

export function choicesOf<M>(rows: readonly object[], column: ReadColumn<M>, picked: readonly string[]) {
	return [...new Set([...rows.map((row) => wordsOf(column, row)), ...picked])].sort(collator.compare);
}
