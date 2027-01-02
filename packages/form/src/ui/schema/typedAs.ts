import { caseIn, THERE } from "#ui/schema/caseIn.ts";
import type { Group, Plan, Values } from "#ui/schema/Plan.ts";
import { rowsOf } from "#ui/schema/rowsOf.ts";
import { itemsIn, valuesIn } from "#ui/schema/valuesIn.ts";

type Entry = readonly [path: string, draft: unknown];

export function typedField(path: string, plan: Plan, value: unknown): readonly Entry[] {
	switch (plan.kind) {
		case "group":
			return Object.entries(typedAs(plan.fields, valuesIn(value) ?? {}, `${path}.`, true));
		case "cases": {
			const chosen = valuesIn(value);
			const tag = chosen === undefined && plan.tag !== THERE ? null : caseIn(plan, value);
			if (chosen === undefined) {
				return [[`${path}.${plan.tag}`, tag]];
			}
			return [[`${path}.${plan.tag}`, tag], ...Object.entries(typedAs(plan.cases.get(String(tag)) ?? [], chosen, `${path}.`, true))];
		}
		case "list":
			return [[path, itemsIn(value).map(plan.item.write)]];
		case "rows":
			return [[path, value === null || value === undefined ? value : rowsOf(itemsIn(value))]];
		case "many":
			return [[path, itemsIn(value)]];
		case "text":
			return [[path, plan.write(value)]];
		default:
			return [[path, value]];
	}
}

// Values as they would stand in the form's fields had a person typed them.
export function typedAs(group: Group, values: Values, prefix = "", whole = false): Values {
	return Object.fromEntries(
		group.flatMap(([name, plan]) => {
			if (name in values) {
				return typedField(prefix + name, plan, values[name]);
			}
			return whole && plan.optional ? [[prefix + name, undefined]] : [];
		}),
	);
}
