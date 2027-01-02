import { rowPlan } from "#ui/schema/entryRows.ts";
import type { Common, Group, Plan, RowsPlan, Values } from "#ui/schema/Plan.ts";
import { isInside } from "#ui/state/Drawn.ts";

type Step = readonly [at: string, plan: Plan];

function from(plan: Plan, at: string, path: string, drafts: Values): readonly Step[] {
	switch (plan.kind) {
		case "group":
			return [[at, plan], ...plansTo(plan.fields, path, drafts, `${at}.`)];
		case "cases":
			return [[at, plan], ...plansTo(plan.cases.get(String(drafts[`${at}.${plan.tag}`])) ?? [], path, drafts, `${at}.`)];
		case "rows": {
			const [key = ""] = path.slice(at.length + 1).split(".");
			return [[at, plan], ...(path === at ? [] : from(rowPlan(plan, key), `${at}.${key}`, path, drafts))];
		}
		default:
			return [[at, plan]];
	}
}

// Every plan on the way to a path, from the outermost in. Without drafts nobody knows which case is chosen, and the way ends there.
export function plansTo(group: Group, path: string, drafts: Values, prefix = ""): readonly Step[] {
	const found = group.find(([name]) => isInside(path, prefix + name));
	return found === undefined ? [] : from(found[1], prefix + found[0], path, drafts);
}

export function listAt(group: Group, path: string, drafts: Values): (Common & RowsPlan) | undefined {
	const [at, plan] = plansTo(group, path, drafts).at(-1) ?? [];
	return at === path && plan?.kind === "rows" ? plan : undefined;
}
