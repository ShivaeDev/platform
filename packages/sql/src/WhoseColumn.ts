import type { Model } from "effect/schema";

declare const WHOSE: unique symbol;

// The mark of a column that says whose a row is. The types carry it too, and a schema built from the marked one keeps it or has it inside, so that a list has to name whose rows it reads.
export interface Mark<TKind extends "owner" | "sharedWith"> {
	readonly Rebuild: Mark<TKind>;
	readonly [WHOSE]: TKind;
}

type HasMark<TSchema, TMark> = TSchema extends TMark
	? true
	: TSchema extends { readonly schema: infer TInner } | { readonly members: readonly (infer TInner)[] } | { readonly from: infer TInner }
		? HasMark<TInner, TMark>
		: never;
type Marked<TModel extends Model.Any, TMark> = {
	[TField in keyof TModel["fields"]]: [HasMark<TModel["fields"][TField], TMark>] extends [never] ? never : TField;
}[keyof TModel["fields"]];
export type OwnerColumn<TModel extends Model.Any> = Marked<TModel, Mark<"owner">>;
export type WhoseColumn<TModel extends Model.Any> = Marked<TModel, Mark<"owner" | "sharedWith">>;
// The column that one row is always named with: its owner or, in a table where nobody owns a row, what it is shared with. Anyone stands in its place.
export type KeeperColumn<TModel extends Model.Any> = [OwnerColumn<TModel>] extends [never] ? WhoseColumn<TModel> : OwnerColumn<TModel>;
