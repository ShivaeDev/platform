import { caseIn, THERE } from "#ui/schema/caseIn.ts";
import { entryKey } from "#ui/schema/entryRows.ts";
import type { Group, Plan, Values } from "#ui/schema/Plan.ts";
import { rowsFor } from "#ui/schema/records.ts";
import { rowsOf } from "#ui/schema/rowsOf.ts";
import { itemsIn, valuesIn } from "#ui/schema/valuesIn.ts";

type Entry = readonly [path: string, draft: unknown];
type Named = ReadonlyMap<string, readonly unknown[]>;
const NONE: Named = new Map();

// Each key of such a table is a field of its own, so the others stay, with what somebody is still writing there.
function typedEntries(path: string, plan: Plan, value: Values, named: Named): readonly Entry[] {
	const keys = new Set((named.get(path) ?? []).map(String));
	const fields = new Map(plan.kind === "group" ? plan.fields : []);
	const inRows = plan.kind === "rows" && plan.table?.named.kind === "group" ? new Map(plan.table.named.fields).get("value") : undefined;
	return Object.entries(value).flatMap(([name, each]) => {
		const field = inRows ?? fields.get(name);
		const at = inRows === undefined ? `${path}.${name}` : `${path}.${entryKey(name)}.value`;
		return field !== undefined && keys.has(name) ? typedField(at, field, each, named) : [];
	});
}

export function typedField(path: string, plan: Plan, value: unknown, named = NONE): readonly Entry[] {
	const table = named.has(path) ? valuesIn(value) : undefined;
	if (table !== undefined) {
		return typedEntries(path, plan, table, named);
	}
	switch (plan.kind) {
		case "group":
			return Object.entries(typedAs(plan.fields, valuesIn(value) ?? {}, `${path}.`, named, true));
		case "cases": {
			const chosen = valuesIn(value);
			const tag = chosen === undefined && plan.tag !== THERE ? null : caseIn(plan, value);
			if (chosen === undefined) {
				return [[`${path}.${plan.tag}`, tag]];
			}
			return [[`${path}.${plan.tag}`, tag], ...Object.entries(typedAs(plan.cases.get(String(tag)) ?? [], chosen, `${path}.`, named, true))];
		}
		case "list":
			return [[path, itemsIn(value).map(String)]];
		case "rows":
			return [
				[path, value === null || value === undefined ? value : rowsOf(plan, itemsIn(rowsFor(plan, value))).map((row) => ({ ...row, filled: true }))],
			];
		case "many":
			return [[path, itemsIn(value)]];
		case "text":
			return [[path, String(value ?? "")]];
		default:
			return [[path, value]];
	}
}

// Values as they would stand in the form's fields had a person typed them.
export function typedAs(group: Group, values: Values, prefix = "", named = NONE, whole = false): Values {
	return Object.fromEntries(
		group.flatMap(([name, plan]) => {
			if (name in values) {
				return typedField(prefix + name, plan, values[name], named);
			}
			return whole && plan.optional ? [[prefix + name, undefined]] : [];
		}),
	);
}
