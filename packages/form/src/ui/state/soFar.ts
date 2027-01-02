import { rowPlan } from "#ui/schema/entryRows.ts";
import type { Group, Plan, Values } from "#ui/schema/Plan.ts";
import type { Reading, Wrong } from "#ui/schema/readPlan.ts";
import { keyOf, rowsIn } from "#ui/schema/rows.ts";
import { valuesIn } from "#ui/schema/valuesIn.ts";
import { isInside } from "#ui/state/Drawn.ts";

function isWrong(wrong: Wrong, path: string): boolean {
	return Object.keys(wrong).some((at) => isInside(at, path));
}

// A field that is wrong has no value yet. In a row that is only that field, so one half written row takes away neither itself nor the others.
export function soFar(reading: Reading, plan: Plan | undefined, path: string, value: unknown): unknown {
	const { drafts, wrong } = reading;
	switch (plan?.kind) {
		case "rows": {
			const rows = rowsIn(drafts[path]);
			const held = value ?? (plan.nullable || plan.optional ? value : []);
			return rows.length > 0 && Array.isArray(held)
				? held.map((row, at) => {
						const key = rows[at] === undefined ? "" : keyOf(rows[at]);
						return inRowSoFar(reading, rowPlan(plan, key), `${path}.${key}`, row);
					})
				: held;
		}
		case "group":
			return fieldsSoFar(reading, plan.fields, path, value);
		default:
			return isWrong(wrong, path) ? undefined : value;
	}
}

function fieldsSoFar(reading: Reading, group: Group, path: string, value: unknown): Values {
	const held = valuesIn(value) ?? {};
	return Object.fromEntries(
		group.flatMap(([name, plan]) => {
			const each = inRowSoFar(reading, plan, `${path}.${name}`, held[name]);
			return each === undefined ? [] : [[name, each]];
		}),
	);
}

function inRowSoFar(reading: Reading, plan: Plan, path: string, value: unknown): unknown {
	return plan.kind === "cases" && valuesIn(value) !== undefined
		? fieldsSoFar(reading, plan.cases.get(String(reading.drafts[`${path}.${plan.tag}`])) ?? [], path, value)
		: soFar(reading, plan, path, value);
}
