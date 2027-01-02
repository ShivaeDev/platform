import type { RowsPlan, Values } from "#ui/schema/Plan.ts";
import { keyIn } from "#ui/schema/records.ts";
import { KEY, type RowDraft } from "#ui/schema/rows.ts";

export function entryKey(key: unknown): string {
	return `=${String(key).replaceAll("%", "%25").replaceAll(".", "%2E")}`;
}

export function isEntry({ table }: RowsPlan, place: string): boolean {
	return table !== undefined && place.startsWith("=");
}

export function rowPlan(plan: RowsPlan, key: string): RowsPlan["row"] {
	return plan.table !== undefined && isEntry(plan, key) ? plan.table.named : plan.row;
}

export function isNamed(keys: readonly unknown[], row: unknown): boolean {
	return keys.some((key) => String(key) === String(keyIn(row)));
}

// What `set` says of a table is what the page knows of it, so a key that the page does not name stays.
export function withUnnamed(table: readonly unknown[], keys: readonly unknown[], from: readonly unknown[]): readonly unknown[] {
	const known = table.map(keyIn);
	return [...table, ...from.filter((row) => !isNamed([...keys, ...known], row))];
}

// The page names the keys itself, such as the seven days, so each has its row, also one that holds nothing yet. A key that the page does not name
// stays in the table and is not shown. A row goes by its key, because no two have the same one.
export function entryRows(table: readonly unknown[], keys: readonly unknown[], start: Values): readonly RowDraft[] {
	const held = table.map((from): RowDraft => ({ from, [KEY]: entryKey(keyIn(from)), ...(!isNamed(keys, from) && { hidden: true }) }));
	const known = new Set(table.map((from) => String(keyIn(from))));
	return [
		...held,
		...keys.filter((key) => !known.has(String(key))).map((key): RowDraft => ({ start: { ...start, ".key": key }, [KEY]: entryKey(key) })),
	];
}
