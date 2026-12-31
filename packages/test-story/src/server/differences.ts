import { matches } from "#server/matches.ts";
import { isMatcher } from "#server/render.ts";

export interface Difference {
	readonly label: string;
	readonly seen: unknown;
	readonly value: unknown;
}

function isObject(value: unknown): value is object {
	return typeof value === "object" && value !== null;
}

function isPlain(value: unknown): boolean {
	return isObject(value) && !isMatcher(value) && [Object.prototype, null].includes(Object.getPrototypeOf(value));
}

type Fields = readonly { readonly key: string; readonly seen: unknown; readonly value: unknown }[];

function fieldsOf(seen: unknown, value: unknown): Fields {
	const comparable = Array.isArray(seen) && Array.isArray(value) ? seen.length === value.length : isPlain(seen) && isPlain(value);
	return comparable && isObject(seen) && isObject(value)
		? Object.entries(value).map(([key, expected]) => ({ key, seen: Reflect.get(seen, key), value: expected }))
		: [];
}

// A large value usually differs in one field, so each difference names the innermost field that holds it.
function inside(seen: unknown, value: unknown, path: readonly string[], above: readonly unknown[]): readonly Difference[] {
	if (matches(seen, value)) {
		return [];
	}
	const fields = above.includes(value) ? [] : fieldsOf(seen, value);
	const found = fields.flatMap((field) => inside(field.seen, field.value, [...path, field.key], [...above, value]));
	return found.length > 0 ? found : [{ label: path.join("."), seen, value }];
}

export function differences({ label, seen, value }: Difference): readonly Difference[] {
	return inside(seen, value, [], []).map((found) => ({ ...found, label: found.label === "" ? label : `${label}, at ${found.label}` }));
}
