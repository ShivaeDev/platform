import { Effect, Schema } from "effect";
import type { Model } from "effect/schema";
import { combinations } from "#combinations.ts";
import { type FindManyFilter, makeFilter } from "#repositoryFilter.ts";

// Only equality and in lists name groups; a not-null test or a range leaves the partition to the ranked read.
function pins(field: Schema.Constraint | undefined, value: unknown): readonly unknown[] | undefined {
	if (value === undefined || field === undefined) {
		return undefined;
	}
	const acceptsValue: (input: unknown) => boolean = Schema.is(field);
	if (acceptsValue(value)) {
		return [value];
	}
	return typeof value === "object" && value !== null && "in" in value && Array.isArray(value.in) ? value.in : undefined;
}

export const pinnedGroups = Effect.fnUntraced(function* (model: Model.Any, partitionBy: readonly string[], input: FindManyFilter<Model.Any> = {}) {
	if (
		Object.values(input).some(
			(value) => typeof value === "object" && value !== null && "in" in value && Array.isArray(value.in) && value.in.length === 0,
		)
	) {
		return { groups: [], remaining: input };
	}
	const { fieldAt } = yield* makeFilter(model);
	const fields = yield* Effect.forEach(partitionBy, fieldAt);
	const columns: (readonly unknown[])[] = [];
	for (const [index, key] of partitionBy.entries()) {
		const values = pins(fields[index], input[key]);
		if (values === undefined) {
			return undefined;
		}
		columns.push(values);
	}
	const remaining: FindManyFilter<Model.Any> = Object.fromEntries(
		Reflect.ownKeys(input).flatMap((key) => (partitionBy.some((column) => column === key) ? [] : [[key, input[key]]])),
	);
	const groupsEncoded: readonly (readonly unknown[])[] = yield* Effect.forEach(combinations(columns), (group) =>
		Schema.encodeUnknownEffect(Schema.Tuple(fields))(group),
	);
	return { groups: groupsEncoded, remaining };
});
