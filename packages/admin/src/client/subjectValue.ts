import { Predicate } from "effect";

export function subjectValue(data: unknown, field: string): string | undefined {
	const value = Predicate.isObject(data) ? data[field] : undefined;
	if (value === undefined || value === null) {
		return undefined;
	}
	return typeof value === "string" ? value : JSON.stringify(value);
}
