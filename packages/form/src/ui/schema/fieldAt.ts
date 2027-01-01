import type { Group, Plan } from "#ui/schema/Plan.ts";
import { isInside } from "#ui/state/Drawn.ts";

// The field that a path stands in, by its own path. One of several cases counts as one field, because its parts only make sense together.
export function fieldAt(group: Group, path: string, prefix = ""): readonly [path: string, plan?: Plan] {
	const found = group.find(([field]) => isInside(path, prefix + field));
	if (found === undefined) {
		return [path];
	}
	const [name, plan] = found;
	return plan.kind === "group" ? fieldAt(plan.fields, path, `${prefix}${name}.`) : [prefix + name, plan];
}
