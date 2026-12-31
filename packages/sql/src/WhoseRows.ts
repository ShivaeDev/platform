import type { Schema } from "effect";
import type { Model } from "effect/schema";
import type { Anyone } from "#anyone.ts";
import type { Listed } from "#filterOperators.ts";
import type { FindManyFilter } from "#repositoryFilter.ts";
import type { KeeperColumn, OwnerColumn, WhoseColumn } from "#WhoseColumn.ts";

type Value<TModel extends Model.Any, TField> = Schema.Struct.Type<TModel["fields"]>[TField & keyof Schema.Struct.Type<TModel["fields"]>];
type OneOf<T> = T | Listed<T>;

type IdOrInList<TModel extends Model.Any, TColumn> =
	| OneOf<TColumn extends OwnerColumn<TModel> ? Value<TModel, TColumn> : NonNullable<Value<TModel, TColumn>>>
	| (TColumn extends KeeperColumn<TModel> ? Anyone : never);
type Naming<TModel extends Model.Any, TColumn extends WhoseColumn<TModel>> = Omit<FindManyFilter<TModel>, WhoseColumn<TModel>> & {
	readonly [TField in Exclude<WhoseColumn<TModel>, TColumn>]?: Exclude<FindManyFilter<TModel>[TField & keyof FindManyFilter<TModel>], undefined>;
} & { readonly [TField in TColumn]: IdOrInList<TModel, TField> };
// One flat object, so that TypeScript says on one line which column is missing. None of its marked columns may be undefined, because a lost id would show more rows and not fewer.
type RowsOf<TModel extends Model.Any, TColumn extends WhoseColumn<TModel>> = {
	readonly [TField in keyof Naming<TModel, TColumn>]: Naming<TModel, TColumn>[TField];
};

// A filter of a table whose rows are somebody's names the owner, another column that says whose a row is, or anyone in the owner's place. Null in such another column is on everybody's rows that belong to no group.
export type WhoseRows<TModel extends Model.Any> = { [TColumn in WhoseColumn<TModel>]: RowsOf<TModel, TColumn> }[WhoseColumn<TModel>];

export type ByWhose<TModel extends Model.Any, TWhose, TShared> = [WhoseColumn<TModel>] extends [never] ? TShared : TWhose;
export type Where<TModel extends Model.Any> = ByWhose<TModel, { readonly where: WhoseRows<TModel> }, { readonly where?: FindManyFilter<TModel> }>;
export type Asked<TModel extends Model.Any, TQuery> = ByWhose<TModel, [query: TQuery], [query?: TQuery]>;
