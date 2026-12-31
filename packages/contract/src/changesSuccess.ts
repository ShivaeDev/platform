import { Schema } from "effect";
import type { QueryShape } from "#operation.ts";
import { QuerySynced, QuerySyncing, QueryUnchanged } from "#queryUpdate.ts";
import { QueryReadDenied } from "#readPolicyErrors.ts";

type ResultSchema<TQuery extends QueryShape> = TQuery extends QueryShape
	? Schema.Struct<{
			_tag: Schema.Literal<"Result">;
			query: Schema.Literal<TQuery["name"]>;
			queryIndex: Schema.Number;
			value: TQuery["success"];
		}>
	: never;

export function changesSuccess<const TQueries extends readonly QueryShape[]>(
	queries: TQueries,
): Schema.Union<
	readonly [typeof QueryReadDenied, typeof QuerySyncing, typeof QuerySynced, typeof QueryUnchanged, ...ResultSchema<TQueries[number]>[]]
>;
export function changesSuccess(queries: readonly QueryShape[]) {
	return Schema.Union([
		QueryReadDenied,
		QuerySyncing,
		QuerySynced,
		QueryUnchanged,
		...queries.map((query) =>
			Schema.Struct({ _tag: Schema.Literal("Result"), query: Schema.Literal(query.name), queryIndex: Schema.Number, value: query.success }),
		),
	]);
}
