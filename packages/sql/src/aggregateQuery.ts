import type { Effect, Schema } from "effect";
import type { Model } from "effect/schema";
import type { SqlError } from "effect/sql/SqlError";
import type { FindManyFilter, OrderedValue } from "#repositoryFilter.ts";

type Row<T extends Model.Any> = Schema.Struct.Type<T["fields"]>;
type Key<T extends Model.Any> = Extract<keyof T["fields"] & keyof Row<T>, string>;
type OrderedKey<T extends Model.Any> = {
	[TKey in Key<T>]: [NonNullable<Row<T>[TKey]>] extends [OrderedValue] ? TKey : never;
}[Key<T>];
interface Operands<T extends Model.Any> {
	count: "*" | Key<T>;
	max: OrderedKey<T>;
	min: OrderedKey<T>;
}
export type AggregateExpression<T extends Model.Any> = {
	[TOperation in keyof Operands<T>]: { readonly [TKey in TOperation]: Operands<T>[TKey] } & Readonly<
		Partial<Record<Exclude<keyof Operands<T>, TOperation>, never>>
	>;
}[keyof Operands<T>];

type AggregateValue<T extends Model.Any, TExpression> = TExpression extends { readonly count: unknown }
	? number
	: TExpression extends Readonly<Record<string, infer TField>>
		? TField extends Key<T>
			? Row<T>[TField] | null
			: never
		: never;

export interface AggregateQuery<T extends Model.Any, TGroup extends readonly Key<T>[], TAggregates> {
	readonly aggregates: TAggregates & Readonly<Partial<Record<TGroup[number], never>>>;
	readonly groupBy: TGroup;
	readonly limit?: number;
	readonly orderBy?: readonly { readonly field: TGroup[number] | Extract<keyof TAggregates, string>; readonly direction: "asc" | "desc" }[];
	readonly where?: FindManyFilter<T>;
}

export type Aggregate<T extends Model.Any> = <
	const TGroup extends readonly [Key<T>, ...Key<T>[]],
	const TAggregates extends Readonly<Record<string, AggregateExpression<T>>>,
>(
	query: AggregateQuery<T, TGroup, TAggregates>,
) => Effect.Effect<
	Array<{
		readonly [TName in TGroup[number] | keyof TAggregates]: TName extends TGroup[number] ? Row<T>[TName] : AggregateValue<T, TAggregates[TName]>;
	}>,
	SqlError | Schema.SchemaError,
	T["fields"][Key<T>]["EncodingServices"] | T["fields"][Key<T>]["DecodingServices"]
>;
