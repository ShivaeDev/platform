import type { Brand, Redacted, Schema } from "effect";
import type { Days } from "@shivaedev/kit/calendar/Day.ts";
import type { IsAny } from "#ui/types/IsAny.ts";

export type Fields = Schema.Struct.Fields;
export type Key = string | number;
export type Value<T> = NonNullable<T>;
type Nothing = Record<never, never>;

export type IsUnion<T, U = T> = [T] extends [never] ? false : T extends unknown ? ([U] extends [T] ? false : true) : never;
export type Fixed<T> = [T] extends [Key] ? (Nothing extends Record<T, 1> ? false : true) : false;
export type Constant<T> = true extends IsAny<T> | IsUnion<T> ? false : [T] extends [boolean] ? true : Fixed<T>;
export type Choice<T> = IsAny<T> extends true ? false : [T] extends [boolean] ? true : [T] extends [Key] ? Fixed<T> : false;
export type IsText<T> = [T] extends [string] | [number]
	? Fixed<T> extends true
		? false
		: true
	: [T] extends [Redacted.Redacted<string>]
		? true
		: false;

type Cents = Brand.Branded<number, "@shivaedev/money/Cents">;
export type IsCents<T> = [T] extends [never] ? false : [Value<T>] extends [Cents] ? true : false;

// Without what stands around a schema, such as `optional`, or what it is stored as: a form asks for what the command gets.
export type Bare<S> = S extends { readonly schema: infer Inner } | { readonly from: Schema.Top; readonly to: infer Inner } ? Bare<Inner> : S;
interface Kinded<out Kind extends string> {
	readonly "~@shivaedev/form/kind"?: Kind;
}
type OwnKind<S> = S extends unknown ? ("~@shivaedev/form/kind" extends keyof S ? (S extends Kinded<infer Kind> ? Kind : never) : never) : never;
// What a schema says of a text that nobody types, such as the id of a photo, also of one that may be absent and of each in a list.
export type KindOf<S> = S extends { readonly schema: infer Inner }
	? KindOf<Inner>
	: S extends { readonly members: readonly (infer Member)[] }
		? KindOf<Member>
		: S extends Schema.$Array<infer Item>
			? OwnKind<Item>
			: OwnKind<S>;
export type Optional<S> = S extends Fields[string] ? (Nothing extends Schema.Struct.Type<{ readonly field: S }> ? true : false) : false;
export type Defaulted<S extends Fields[string]> =
	Optional<S> extends true ? false : Nothing extends Schema.Struct.MakeIn<{ readonly field: S }> ? true : false;
export type StructOf<S> =
	Optional<S> extends true ? never : S extends { readonly Type: Days } ? never : Bare<S> extends Schema.Struct<infer F extends Fields> ? F : never;
export type ElementOf<S> = Optional<S> extends true ? never : Bare<S> extends Schema.$Array<infer Item> ? Item["Type"] : never;
export type Present<S> = S extends { readonly Type: Days | null | undefined }
	? never
	: Bare<S> extends { readonly members: readonly [infer Member, Schema.Null | Schema.Undefined] }
		? Present<Member>
		: Bare<S>;
export type ItemOf<S> = S extends Schema.$Array<infer Item> | Schema.NonEmptyArray<infer Item> ? Item : never;
export type Open<S extends Fields[string]> = null extends S["Type"] ? "null" : Optional<S> extends true ? "null" : never;
