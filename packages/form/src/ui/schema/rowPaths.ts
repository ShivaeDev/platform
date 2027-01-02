import type { Values } from "#ui/schema/Plan.ts";
import { keyOf, type RowDraft, rowsIn } from "#ui/schema/rows.ts";

// A schema counts the rows, and the form calls them by their keys.
export function byKey(drafts: Values, path: string): string {
	return path.split(".").reduce((at, name) => {
		const row = rowsIn(drafts[at])[Number(name)];
		return `${at}.${row === undefined ? name : keyOf(row)}`;
	});
}

export function byPlace(drafts: Values, path: string): string {
	const names = path.split(".");
	return names
		.map((name, depth) => {
			const at = rowsIn(drafts[names.slice(0, depth).join(".")]).findIndex((row) => keyOf(row) === name);
			return at === -1 ? name : `${at}`;
		})
		.join(".");
}

// What was typed into rows that are gone now, or into all of them once the whole list is another, goes with them.
export function withoutGone(typed: Values, path: string, rows: readonly RowDraft[] = []): Values {
	const stands = rows.map((row) => `${path}.${keyOf(row)}.`);
	return Object.fromEntries(Object.entries(typed).filter(([at]) => !at.startsWith(`${path}.`) || stands.some((row) => at.startsWith(row))));
}
