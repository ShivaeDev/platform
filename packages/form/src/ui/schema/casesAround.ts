import type { Group, Values } from "#ui/schema/Plan.ts";

// Typing inside a case also chooses it, so that a later answer of the server with another case doesn't take the text away.
export function casesAround(group: Group, path: string, drafts: Values, prefix = ""): Values {
	const found = group.find(([field]) => path.startsWith(`${prefix}${field}.`));
	if (found === undefined) {
		return {};
	}
	const [name, plan] = found;
	const at = prefix + name;
	if (plan.kind === "group") {
		return casesAround(plan.fields, path, drafts, `${at}.`);
	}
	if (plan.kind !== "cases" || path === `${at}.${plan.tag}`) {
		return {};
	}
	const tag = `${at}.${plan.tag}`;
	return { [tag]: drafts[tag], ...casesAround(plan.cases.get(String(drafts[tag])) ?? [], path, drafts, `${at}.`) };
}
