import { Effect } from "effect";
import { inCase } from "#ui/schema/inCase.ts";
import type { Group, Plan, Values } from "#ui/schema/Plan.ts";

// A schema gives a default as an Effect, and a form has to show it in its first frame.
export function defaultsAt(plan: Plan, path: string): Values {
	if (plan.start !== undefined) {
		return { [path]: Effect.runSync(plan.start) };
	}
	switch (plan.kind) {
		case "cases":
			return Object.assign({}, ...[...plan.cases].map(([tag, fields]) => defaultsOf(fields, inCase(path, tag))));
		case "group":
			return defaultsOf(plan.fields, `${path}.`);
		case "rows": {
			// Two empty rows that a list begins with are two records, so each has a made up id of its own.
			const empty = Array.from({ length: plan.least }, (_, at) => defaultsAt(plan.row, `${path}[+${at + 1}]`));
			return Object.assign(defaultsAt(plan.row, `${path}[]`), ...empty);
		}
		default:
			return {};
	}
}

export function defaultsOf(group: Group, prefix = ""): Values {
	return Object.assign({}, ...group.map(([name, plan]) => defaultsAt(plan, prefix + name)));
}
