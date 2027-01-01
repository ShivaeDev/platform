import type { Group, Values } from "#ui/schema/Plan.ts";

// A record holds null where nobody has filled in yet what the command needs, so that field starts empty.
export function recordIn(group: Group, props: Values): Values {
	const blank = group
		.filter(([field, { nullable, optional, start }]) =>
			props[field] === null ? !nullable : field in props && props[field] === undefined && !optional && start === undefined,
		)
		.map(([field]) => [field, undefined]);
	return { ...Object.fromEntries(Object.entries(props).filter(([, value]) => value !== undefined)), ...Object.fromEntries(blank) };
}
