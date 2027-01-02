import { Predicate } from "effect";
import { caseIn } from "#ui/schema/caseIn.ts";
import type { Group, Plan, RowsPlan, Values } from "#ui/schema/Plan.ts";
import { valuesIn } from "#ui/schema/valuesIn.ts";

export function keyIn(row: unknown): unknown {
	return Predicate.hasProperty(row, "key") ? row.key : undefined;
}

// A table, such as an amount for each item, is a list of rows with a key and a value while it is in the form. What already is one stays.
export function rowsFor({ table }: RowsPlan, value: unknown): unknown {
	const held = Array.isArray(value) ? undefined : valuesIn(value);
	return table === undefined || held === undefined ? value : Object.entries(held).map(([name, each]) => ({ key: table.keyOf(name), value: each }));
}

export function fieldsIn(plan: Plan, value: unknown): Group {
	if (plan.kind === "group") {
		return plan.fields;
	}
	return plan.kind === "cases" ? (plan.cases.get(String(caseIn(plan, value))) ?? []) : [];
}

export function holdsTable(plan: Plan): boolean {
	switch (plan.kind) {
		case "cases":
			return [...plan.cases.values()].flat().some(([, each]) => holdsTable(each));
		case "group":
			return plan.fields.some(([, each]) => holdsTable(each));
		case "rows":
			return plan.table !== undefined || holdsTable(plan.row);
		default:
			return false;
	}
}

// The value as the command takes it. A row without a key or without a value is not in the table yet. What holds no table stays the same object, so
// that a form without one reads and compares as fast as if there were none.
export function outward(plan: Plan, value: unknown): unknown {
	if (!holdsTable(plan)) {
		return value;
	}
	if (plan.kind === "rows" && Array.isArray(value)) {
		const rows = value.map((row) => outward(plan.row, row));
		return plan.table
			? Object.fromEntries(
					rows.flatMap((row) => {
						const { key, value: each } = valuesIn(row) ?? {};
						return key === undefined || each === undefined ? [] : [[String(key), each]];
					}),
				)
			: rows;
	}
	const values = valuesIn(value);
	return values === undefined || fieldsIn(plan, value).length === 0 ? value : outwardIn(fieldsIn(plan, value), values);
}

export function outwardIn(group: Group, values: Values): Values {
	if (!group.some(([, plan]) => holdsTable(plan))) {
		return values;
	}
	const plans = new Map(group);
	return Object.fromEntries(
		Object.entries(values).map(([name, value]) => {
			const plan = plans.get(name);
			return [name, plan === undefined ? value : outward(plan, value)];
		}),
	);
}
