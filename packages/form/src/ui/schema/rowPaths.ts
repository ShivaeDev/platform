import { rowPlan } from "#ui/schema/entryRows.ts";
import type { Group, Plan, RowsPlan, Values } from "#ui/schema/Plan.ts";
import { keyOf, type RowDraft, rowsIn } from "#ui/schema/rows.ts";

type Names = readonly string[];

// The row that a schema means, and the names that lead on inside it. It counts the rows of a list and calls those of a table by their keys, which may
// hold dots as a path does, so of two that fit it is the longer one.
function rowAt({ table }: RowsPlan, drafts: Values, at: string, names: Names): readonly [row: string, more: Names] | undefined {
	const rows = rowsIn(drafts[at]).map(keyOf);
	if (table === undefined) {
		const row = rows[Number(names[0])];
		return row === undefined ? undefined : [row, names.slice(1)];
	}
	const [found] = rows
		.map((row) => ({ key: String(drafts[`${at}.${row}.key`]).split("."), row }))
		.filter(({ key }) => key.every((part, index) => names[index] === part))
		.toSorted((one, other) => other.key.length - one.key.length);
	return found && [found.row, ["value", ...names.slice(found.key.length)]];
}

export function within(plan: Plan | undefined, drafts: Values, at: string, names: Names): string {
	if (names.length === 0) {
		return at;
	}
	const [name = "", ...more] = names;
	switch (plan?.kind) {
		case "group":
			return within(new Map(plan.fields).get(name), drafts, `${at}.${name}`, more);
		case "cases":
			return within(new Map(plan.cases.get(String(drafts[`${at}.${plan.tag}`]))).get(name), drafts, `${at}.${name}`, more);
		case "rows": {
			const [row, inside = []] = rowAt(plan, drafts, at, names) ?? [];
			return row === undefined ? [at, ...names].join(".") : within(rowPlan(plan, row), drafts, `${at}.${row}`, inside);
		}
		default:
			return [at, ...names].join(".");
	}
}

export function byKey(group: Group, drafts: Values, path: string): string {
	const [name = "", ...more] = path.split(".");
	return within(new Map(group).get(name), drafts, name, more);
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
