import { caseIn, THERE } from "#ui/schema/caseIn.ts";
import type { Group, Plan, Values } from "#ui/schema/Plan.ts";
import { rowsFor } from "#ui/schema/records.ts";
import { valuesIn } from "#ui/schema/valuesIn.ts";

function heldIn(group: Group, values: Values): Values {
	return Object.fromEntries(
		group.flatMap(([name, plan]) => {
			const value = valueFor(plan, values[name]);
			return value === undefined ? [] : [[name, value]];
		}),
	);
}

// What a field takes of a value that the page hands in. A row often comes with more than the command asks for, such as the name of its food.
export function valueFor(plan: Plan, value: unknown): unknown {
	if (value === null) {
		return plan.nullable ? null : undefined;
	}
	if (plan.kind === "rows") {
		const rows = rowsFor(plan, value);
		return Array.isArray(rows) ? rows.map((row) => valueFor(plan.row, row)) : rows;
	}
	const values = valuesIn(value);
	if (values === undefined) {
		return value;
	}
	if (plan.kind === "cases") {
		const tag = caseIn(plan, value);
		return { ...(plan.tag !== THERE && { [plan.tag]: tag }), ...heldIn(plan.cases.get(String(tag)) ?? [], values) };
	}
	return plan.kind === "group" ? heldIn(plan.fields, values) : value;
}

// A record holds null where nobody has filled in yet what the command needs, so that field starts empty.
export function recordIn(group: Group, props: Values): Values {
	const plans = new Map(group);
	return Object.fromEntries(
		Object.entries(props).flatMap(([name, given]) => {
			const plan = plans.get(name);
			const value = plan === undefined ? given : valueFor(plan, given);
			const startsEmpty = plan !== undefined && value === undefined && (given === null || !(plan.optional || plan.start !== undefined));
			return value === undefined && !startsEmpty ? [] : [[name, value]];
		}),
	);
}
