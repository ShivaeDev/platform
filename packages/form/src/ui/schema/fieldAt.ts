import type { Group, Plan } from "#ui/schema/Plan.ts";
import { plansTo } from "#ui/schema/plansTo.ts";

// The field that a path stands in, by its own path. One of several cases counts as one field, because its parts only make sense together.
export function fieldAt(group: Group, path: string): readonly [path: string, plan?: Plan] {
	return plansTo(group, path, {}).find(([, { kind }]) => kind !== "group") ?? [path];
}
