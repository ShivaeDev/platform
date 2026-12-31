import type { Model } from "effect/schema";

declare const WHOSE: unique symbol;

// The mark of a column that says whose a row is. The types carry it too, and a schema built from the marked one keeps it or wraps it, so that a list has to name whose rows it reads.
export interface Mark<TKind extends "owner" | "belongsTo"> {
	readonly Rebuild: Mark<TKind>;
	readonly [WHOSE]: TKind;
}

type Wrapping<TMark> = TMark | { readonly schema: TMark } | { readonly members: readonly [TMark, ...unknown[]] };
type Marked<TModel extends Model.Any, TMark> = {
	[TField in keyof TModel["fields"]]: TModel["fields"][TField] extends Wrapping<TMark> ? TField : never;
}[keyof TModel["fields"]];
export type OwnerColumn<TModel extends Model.Any> = Marked<TModel, Mark<"owner">>;
export type WhoseColumn<TModel extends Model.Any> = Marked<TModel, Mark<"owner" | "belongsTo">>;
// The column that one row is always named with: its owner or, in a table where nobody owns a row, what it belongs to. Anyone stands in its place.
export type KeeperColumn<TModel extends Model.Any> = [OwnerColumn<TModel>] extends [never] ? WhoseColumn<TModel> : OwnerColumn<TModel>;
