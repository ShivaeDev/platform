import { fieldAt } from "#ui/schema/fieldAt.ts";
import type { Group, Values } from "#ui/schema/Plan.ts";
import { isInside } from "#ui/state/Drawn.ts";

// What was typed into a list or into one of several cases stays or goes together. A list alone would say again what stood in its rows before, and
// a case that she comes back to would be empty.
export function withWhole(group: Group, left: Values, typed: Values): Values {
	const fields = Object.keys(left)
		.map((path) => fieldAt(group, path))
		.flatMap(([path, plan]) => (plan?.kind === "rows" || plan?.kind === "cases" ? [path] : []));
	return { ...Object.fromEntries(Object.entries(typed).filter(([path]) => fields.some((field) => isInside(path, field)))), ...left };
}
