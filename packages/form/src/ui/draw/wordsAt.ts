import { Predicate } from "effect";
import { valueAt } from "#ui/schema/valuesIn.ts";
import type { Drawn } from "#ui/state/Drawn.ts";

// What a value says in the words of the fields that stand at its place, or as it is where nobody sees them yet.
export function wordsAt({ reads }: Drawn, place: string, value: unknown): string {
	const own = reads.get(place);
	if (own !== undefined) {
		return isNothing(value) ? "" : own(value);
	}
	const fields = [...reads].filter(([path]) => path.startsWith(`${place}.`));
	const parts: readonly string[] =
		fields.length > 0
			? fields
					.map(([path, read]) => [valueAt({ value }, `value${path.slice(place.length)}`), read] as const)
					.flatMap(([part, read]) => (isNothing(part) ? [] : [read(part)]))
			: leavesIn(value);
	return parts.filter((words) => words !== "").join(", ");
}

function isNothing(value: unknown): boolean {
	return value === undefined || value === null || value === "";
}

function leavesIn(value: unknown): readonly string[] {
	return Predicate.isObject(value) || Array.isArray(value) ? Object.values(value).flatMap(leavesIn) : [String(value ?? "")];
}
