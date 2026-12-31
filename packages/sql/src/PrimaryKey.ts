import type { Schema } from "effect";
import type { Model } from "effect/schema";

export type IdColumn<TModel extends Model.Any> = keyof TModel["Type"] & keyof TModel["update"]["Type"] & keyof TModel["fields"];
export type PrimaryKey<TModel extends Model.Any> = IdColumn<TModel> | readonly [IdColumn<TModel>, IdColumn<TModel>, ...IdColumn<TModel>[]];

export type KeyColumn<TModel extends Model.Any, TId extends PrimaryKey<TModel>> = TId extends readonly IdColumn<TModel>[]
	? TId[number]
	: Extract<TId, IdColumn<TModel>>;

// A key of one column is its bare value, and a key of several is an object with a value for each.
export type KeyValue<TModel extends Model.Any, TId extends PrimaryKey<TModel>> = TId extends readonly IdColumn<TModel>[]
	? Pick<TModel["Type"], TId[number]>
	: TModel["fields"][Extract<TId, IdColumn<TModel>>]["Type"];

type UpdateColumn<TModel extends Model.Any> = Extract<keyof TModel["fields"] & keyof TModel["update"]["Type"], string>;
export type VersionColumn<TModel extends Model.Any, TId extends PrimaryKey<TModel>> = {
	[TKey in UpdateColumn<TModel>]: TModel["fields"][TKey] extends Schema.ConstraintCodec<number, number, never, never>
		? TModel["update"]["Type"] extends Readonly<Record<TKey, number>>
			? TKey
			: never
		: never;
}[UpdateColumn<TModel>] &
	Exclude<keyof TModel["fields"], KeyColumn<TModel, TId> | keyof TModel["insert"]["Type"]>;
