import { Effect, Schema, SchemaIssue } from "effect";
import type { Model } from "effect/schema";
import type { FindManyFilter } from "#repositoryFilter.ts";
import { type TupleFilter, tupleFilter } from "#tupleIn.ts";
import type { ByWhose, WhoseRows } from "#WhoseRows.ts";

// A read shows more rows when an entry is undefined, but a delete would take them: with a lost id, everything the person has.
type Defined<TFilter> = { readonly [TKey in keyof TFilter]: Exclude<TFilter[TKey], undefined> };
type Restricting<TFilter> = {
	readonly [TKey in keyof TFilter]-?: TFilter & Readonly<Required<Record<TKey, Exclude<TFilter[TKey], undefined>>>>;
}[keyof TFilter];

export interface DefinedEntryRequired {
	readonly "a delete needs one defined filter entry": never;
}

// A write to the rows that a filter selects, or that a key of one column names. TypeScript reports the refusal of the last signature, so rows that are somebody's have only one, and the others end with one that no value fits.
export type WriteToRows<TModel extends Model.Any, TKey, TResult> = ByWhose<
	TModel,
	(where: Extract<TKey, bigint | number | string> | Defined<WhoseRows<TModel>>) => TResult,
	((key: TKey) => TResult) &
		((where: Restricting<Defined<FindManyFilter<TModel>>>) => TResult) &
		((where: FindManyFilter<TModel> & DefinedEntryRequired) => TResult)
>;

const decodeFilter = Schema.decodeUnknownEffect(Schema.Record(Schema.PropertyKey, Schema.Unknown));

export const restrictingFilter = Effect.fnUntraced(function* (input: unknown) {
	const filter: Readonly<Record<string, unknown>> & Partial<TupleFilter<Model.Any>> = yield* decodeFilter(input);
	const lost = Object.keys(filter).find((column) => filter[column] === undefined);
	if (lost !== undefined) {
		const issue = new SchemaIssue.InvalidValue({ message: "A delete filter takes no undefined value" });
		return yield* Effect.fail(new Schema.SchemaError(new SchemaIssue.Pointer(["where", lost], issue)));
	}
	if (filter[tupleFilter] === undefined && Object.keys(filter).length === 0) {
		return yield* Effect.fail(new Schema.SchemaError(new SchemaIssue.InvalidValue({ message: "A delete filter needs at least one entry" })));
	}
	return filter;
});
