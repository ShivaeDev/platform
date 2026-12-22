import type { Schema } from "effect";
import type { Model } from "effect/schema";
import type { Filterable } from "#encryptedKeys.ts";
import type { Comparisons, FindManyFilter } from "#repositoryFilter.ts";

type Fields<TModel extends Model.Any> = Schema.Struct.Type<TModel["fields"]>;
interface Incoming<TModel extends Model.Any, TValue> {
	readonly excluded: {
		[TKey in keyof Fields<TModel>]: [Fields<TModel>[TKey]] extends [TValue] ? TKey : never;
	}[keyof Fields<TModel>];
}
export type UpsertFilter<TModel extends Model.Any> = {
	readonly [TKey in keyof Fields<TModel> as Filterable<TModel, TKey>]?:
		| (TKey extends keyof FindManyFilter<TModel> ? FindManyFilter<TModel>[TKey] : never)
		| Incoming<TModel, Fields<TModel>[TKey]>
		| Comparisons<Fields<TModel>[TKey], NonNullable<Fields<TModel>[TKey]> | Incoming<TModel, NonNullable<Fields<TModel>[TKey]>>>;
};
