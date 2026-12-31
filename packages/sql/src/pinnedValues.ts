import { Schema } from "effect";

// The values that a filter entry allows its field, when it names them: one value or a list. A range or a not-null test names none.
export function pinnedValues(field: Schema.Constraint | undefined, value: unknown): readonly unknown[] | undefined {
	if (field === undefined || value === undefined) {
		return undefined;
	}
	const acceptsValue: (input: unknown) => boolean = Schema.is(field);
	if (acceptsValue(value)) {
		return [value];
	}
	return typeof value === "object" && value !== null && "in" in value && Array.isArray(value.in) ? value.in : undefined;
}
