import type { Schema } from "effect";
import type { Model } from "effect/schema";

export type Row<TModel extends Model.Any> = Schema.Struct.Type<TModel["fields"]>;
export type Key<TModel extends Model.Any> = Extract<keyof TModel["fields"] & keyof Row<TModel>, string>;
