import { Effect, Schema } from "effect";
import type { Model } from "effect/schema";
import { combinations } from "#combinations.ts";
import { pinnedValues } from "#pinnedValues.ts";
import type { FindManyFilter } from "#repositoryFilter.ts";

export const pinnedGroups = Effect.fnUntraced(function* (
	fields: readonly Schema.Constraint[],
	partitionBy: readonly string[],
	input: FindManyFilter<Model.Any> = {},
) {
	const columns: (readonly unknown[])[] = [];
	for (const [index, key] of partitionBy.entries()) {
		const values = pinnedValues(fields[index], input[key]);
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
