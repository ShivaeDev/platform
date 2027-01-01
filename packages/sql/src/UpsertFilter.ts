import type { Model } from "effect/schema";
import type { Anyone } from "#anyone.ts";
import type { Filterable } from "#encryptedKeys.ts";
import type { Row } from "#Row.ts";
import type { Comparisons, FindManyFilter } from "#repositoryFilter.ts";
import type { KeeperColumn } from "#WhoseColumn.ts";

interface Incoming<TModel extends Model.Any, TValue> {
	readonly excluded: {
		[TKey in keyof Row<TModel>]: [Row<TModel>[TKey]] extends [TValue] ? TKey : never;
	}[keyof Row<TModel>];
}
export type UpsertFilter<TModel extends Model.Any> = {
	readonly [TKey in keyof Row<TModel> as Filterable<TModel, TKey>]?:
		| (TKey extends keyof FindManyFilter<TModel> ? FindManyFilter<TModel>[TKey] : never)
		| (TKey extends KeeperColumn<TModel> ? Anyone : never)
		| Incoming<TModel, Row<TModel>[TKey]>
		| Comparisons<Row<TModel>[TKey], NonNullable<Row<TModel>[TKey]> | Incoming<TModel, NonNullable<Row<TModel>[TKey]>>>;
};
