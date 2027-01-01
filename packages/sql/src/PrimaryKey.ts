import type { Schema } from "effect";
import type { Model } from "effect/schema";
import type { KeeperColumn } from "#WhoseColumn.ts";

export type IdColumn<TModel extends Model.Any> = keyof TModel["Type"] & keyof TModel["update"]["Type"] & keyof TModel["fields"];
export type PrimaryKey<TModel extends Model.Any> = IdColumn<TModel> | readonly [IdColumn<TModel>, IdColumn<TModel>, ...IdColumn<TModel>[]];

export type KeyColumn<TModel extends Model.Any, TId extends PrimaryKey<TModel>> = TId extends readonly IdColumn<TModel>[]
	? TId[number]
	: Extract<TId, IdColumn<TModel>>;

// The columns that name one row. The owner, or else the list or group, is always among them, so that an id from a browser alone reaches nobody's row.
export type RowColumn<TModel extends Model.Any, TId extends PrimaryKey<TModel>> = KeyColumn<TModel, TId> | KeeperColumn<TModel>;

// A row that one column names is asked for by the bare value, and one that several name by an object with a value for each.
export type KeyValue<TModel extends Model.Any, TId extends PrimaryKey<TModel>> = [RowColumn<TModel, TId>] extends [TId]
	? TModel["fields"][RowColumn<TModel, TId>]["Type"]
	: Pick<TModel["Type"], RowColumn<TModel, TId> & keyof TModel["Type"]>;

type UpdateColumn<TModel extends Model.Any> = Extract<keyof TModel["fields"] & keyof TModel["update"]["Type"], string>;
export type VersionColumn<TModel extends Model.Any, TId extends PrimaryKey<TModel>> = {
	[TKey in UpdateColumn<TModel>]: TModel["fields"][TKey] extends Schema.ConstraintCodec<number, number, never, never>
		? TModel["update"]["Type"] extends Readonly<Record<TKey, number>>
			? TKey
			: never
		: never;
}[UpdateColumn<TModel>] &
	Exclude<keyof TModel["fields"], KeyColumn<TModel, TId> | keyof TModel["insert"]["Type"]>;
export type VersionOf<TModel extends Model.Any, TId extends PrimaryKey<TModel>> = Extract<VersionColumn<TModel, TId>, "version">;
