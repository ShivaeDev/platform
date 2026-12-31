import { Effect } from "effect";
import { inCase } from "#ui/schema/inCase.ts";
import type { Group, Values } from "#ui/schema/Plan.ts";

// A schema gives a default as an Effect, and a form has to show it in its first frame.
export function defaultsOf(group: Group, prefix = ""): Values {
	return Object.fromEntries(
		group.flatMap(([name, plan]) => {
			const path = prefix + name;
			if (plan.start !== undefined) {
				return [[path, Effect.runSync(plan.start)]];
			}
			if (plan.kind === "cases") {
				return [...plan.cases].flatMap(([tag, fields]) => Object.entries(defaultsOf(fields, inCase(path, tag))));
			}
			return plan.kind === "group" ? Object.entries(defaultsOf(plan.fields, `${path}.`)) : [];
		}),
	);
}
