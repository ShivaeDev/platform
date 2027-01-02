import { THERE } from "#ui/schema/caseIn.ts";
import { mayBeBlank } from "#ui/schema/mayBeBlank.ts";
import type { Plan } from "#ui/schema/Plan.ts";

// What each key of a table holds. A schema that lists its keys may say something else for each.
function entriesIn(plan: Plan): readonly Plan[] {
	if (plan.kind === "group") {
		return plan.fields.map(([, each]) => each);
	}
	const named = plan.kind === "rows" ? plan.table?.named : undefined;
	return named?.kind === "group" ? named.fields.flatMap(([name, each]) => (name === "value" ? [each] : [])) : [];
}

export function mayAllBeBlank(plan: Plan): boolean {
	const entries = entriesIn(plan);
	return entries.length > 0 && entries.every((each) => "attrs" in each && mayBeBlank(each));
}

function isShort(plan: Plan): boolean {
	return "attrs" in plan && ("inputmode" in plan.attrs || plan.attrs.type === "time");
}

function partsOf(plan: Plan): readonly Plan[] {
	const fields = plan.kind === "cases" && plan.tag === THERE ? [...plan.cases.values()].flat() : [];
	return (plan.kind === "group" ? plan.fields : fields).map(([, each]) => each);
}

// Numbers and times are short enough to stand on one line with their key: one for each key `beside` it, or two in `columns`.
export function besideKeys(plan: Plan): "beside" | "columns" | undefined {
	const entries = entriesIn(plan);
	if (entries.every((each) => "attrs" in each && "inputmode" in each.attrs)) {
		return entries.length > 0 ? "beside" : undefined;
	}
	const parts = entries.map(partsOf);
	return parts.every((fields) => fields.length > 0 && fields.length <= 2 && fields.every(isShort)) ? "columns" : undefined;
}
