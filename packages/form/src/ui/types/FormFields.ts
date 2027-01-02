import type { Schema } from "effect";
import type { View } from "effect/ui";
import type { Day } from "@shivaedev/kit/calendar/Day.ts";
import type { CaseFields, CaseNames } from "#ui/types/CaseFields.ts";
import type { Choices, Typed } from "#ui/types/Choices.ts";
import type { DayField, DaysField, IsDay, IsDays } from "#ui/types/dayFields.ts";
import type { Constant, ElementOf, Fields, Fixed, IsCents, IsText, Key, KindOf, Optional, StructOf, Value } from "#ui/types/fieldKinds.ts";
import type { IsMoment, IsSecret, Look, Looks, MomentField, SecretField, Sets, Typing } from "#ui/types/fieldOptions.ts";
import type { IsAny } from "#ui/types/IsAny.ts";
import type { Money } from "#ui/types/Money.ts";
import type { Own } from "#ui/types/ownControl.ts";
import type { Needed } from "#ui/types/PropsFor.ts";
import type { RowsField } from "#ui/types/RowFields.ts";
import type { Always, Left, Piece, ShownIn, Shows } from "#ui/types/Shows.ts";

type Inside<C> = View.Requirements<C extends readonly unknown[] ? C[number] : C>;
type Draw<P extends string, T, Kind> = <const C extends View.Content<never, unknown> | View.Children<never>>(
	label: string,
	control: (field: Own<T, [Kind] extends [never] ? "text" : Kind>) => C,
	look?: Look,
) => Piece<P | ShownIn<Inside<C>>, Exclude<Inside<C>, Shows<string>>>;

type Complete<TMissing, TPiece> = [TMissing] extends [never] ? TPiece : { readonly "has no control": TMissing };
type CaseViews<P extends string, S, C> = {
	readonly [V in keyof C]: V extends "null" ? string : readonly [label: string, view: (fields: FormFields<CaseFields<S, V>, `${P}.`>) => C[V]];
};
type Lacking<P extends string, S, C> = {
	[V in Exclude<keyof C, "null">]: 0 extends 1 & View.Requirements<C[V]> ? never : Exclude<Needed<CaseFields<S, V>, `${P}.`>, Always<C[V]>>;
}[Exclude<keyof C, "null">];
type CaseContent = View.Content<never, unknown> | View.Children<never> | null;
type CasesField<P extends string, S extends Fields[string]> = <const C extends Readonly<Record<CaseNames<S>, CaseContent>>>(
	label: string,
	cases: CaseViews<P, S, C> & Readonly<Record<CaseNames<S>, unknown>> & (null extends S["Type"] ? { readonly null: string } : unknown),
	look?: Look,
) => Complete<Lacking<P, S, C>, Piece<P, Left<C[Exclude<keyof C, "null">]>>>;

type Empty<S extends Fields[string]> = null extends S["Type"] ? null : Optional<S> extends true ? null : never;
type Open<S extends Fields[string]> = null extends S["Type"] ? "null" : Optional<S> extends true ? "null" : never;

// One signature, because of two an error names only the last, and the pairs that a page makes with `map` would be read as plain arrays.
type TextField<P extends string, T, All> = (label: string, given?: Typed<T, All>, more?: Look & Looks<T> & Sets<T, All>) => Piece<P>;

type NoControl<P extends string> = (label: "No control fits this by itself: write .draw(label, control)", ...more: readonly unknown[]) => Piece<P>;

type ItemsField<P extends string, T> = IsAny<T> extends true ? NoControl<P> : TypedItemsField<P, T>;
type TypedItemsField<P extends string, T> =
	Fixed<T> extends true
		? (label: string, words: Readonly<Record<T & Key, string>>, look?: Look & Looks<T>) => Piece<P>
		: IsCents<T> extends true
			? MoneyField<P, T, never>
			: [T] extends [Key]
				? (label: string, given?: Choices<T> | Look, look?: Look & Looks<T>) => Piece<P>
				: IsMoment<T> extends true
					? (label: string, choices: Choices<T>, look?: Look) => Piece<P>
					: NoControl<P>;

type SaysMoney = 'Say the currency after the label: euros, which is money("EUR") from @shivaedev/money/money.ts';
interface MoneyField<P extends string, T, All> {
	(label: SaysMoney): Piece<P>;
	(label: string, words: Choices<T> | Money, more?: Look & Looks<T> & Sets<T, All> & Typing): Piece<P>;
}

type SingleField<P extends string, S extends Fields[string], All, T = S["Type"]> = IsAny<T> extends true ? NoControl<P> : TypedField<P, S, All, T>;

type TypedField<P extends string, S extends Fields[string], All, T> = [Value<T>] extends [boolean]
	? (label: string, more?: Look & Sets<boolean, All>) => Piece<P>
	: IsDays<T> extends true
		? DaysField<T, All, Piece<P>>
		: IsDay<T> extends true
			? DayField<T, All, Piece<P>>
			: WrittenField<P, S, All, T>;

type WrittenField<P extends string, S extends Fields[string], All, T> =
	IsMoment<T> extends true
		? MomentField<T, Piece<P>>
		: IsSecret<T> extends true
			? SecretField<Piece<P>>
			: IsCents<T> extends true
				? MoneyField<P, T, All>
				: KeyField<P, S, All, T>;

type KeyField<P extends string, S extends Fields[string], All, T> =
	IsText<Value<T>> extends true
		? TextField<P, T, All>
		: [Value<T>] extends [Key]
			? (
					label: string,
					words: Readonly<Record<Extract<Value<T>, Key> | Open<S>, string>>,
					more?: Look & Looks<Value<T> | Empty<S>> & Sets<T, All>,
				) => Piece<P>
			: NoControl<P>;

type Labelled<P extends string, S extends Fields[string], All> = [KindOf<S>] extends [never]
	? Implied<P, S, All>
	: (label: NobodyTypes<KindOf<S>>) => Piece<P>;

type NobodyTypes<Kind> = Kind extends `${infer Name} by ${infer Control}` ? `Nobody types a ${Name}: write .draw(label, ${Control})` : never;

// Two fields for one span may be in the wrong order, and nobody sees in them which days are taken. Where the last day may be open, they are two.
type SpanInTwo<F, K> = K extends "from" | "to"
	? F extends { readonly from: { readonly Type: infer From extends Day }; readonly to: { readonly Type: Day } }
		? IsAny<From> extends true
			? false
			: true
		: false
	: false;
type OneField<P extends string> = (
	label: "From one day to another is one field: write days: Days in the payload, from @shivaedev/identity/day.ts",
	...more: readonly unknown[]
) => Piece<P>;

type Implied<P extends string, S extends Fields[string], All> = [CaseNames<S>] extends [never]
	? [ElementOf<S>] extends [never]
		? SingleField<P, S, All>
		: ItemsField<P, ElementOf<S>>
	: CasesField<P, S>;

type OfRows<S> = S extends { readonly schema: infer Inner }
	? OfRows<Inner>
	: S extends { readonly members: readonly (infer Member)[] }
		? OfRows<Member>
		: S extends Schema.$Array<Schema.Struct<infer I extends Fields>>
			? I
			: never;
type ListOfRows<P extends string> = (label: "Rows come from a file: write .fromFile(label, columns)", ...columns: readonly unknown[]) => Piece<P>;

interface Read<out T> {
	readonly theirs: T | null | undefined;
	readonly value: T | undefined;
}

export type FormFields<F extends Fields, P extends string = "", All = Schema.Struct.Type<F>> = {
	readonly [K in keyof F & string as true extends Constant<F[K]["Type"]> | IsAny<F[K]> ? never : K]: [StructOf<F[K]>] extends [never]
		? ([OfRows<F[K]>] extends [never]
				? SpanInTwo<F, K> extends true
					? OneField<`${P}${K}`>
					: Labelled<`${P}${K}`, F[K], All>
				: ListOfRows<`${P}${K}`> & { readonly fromFile: RowsField<Piece<`${P}${K}`>, OfRows<F[K]>> }) & {
				readonly draw: Draw<`${P}${K}`, F[K]["Type"], KindOf<F[K]>>;
			} & Read<F[K]["Type"]>
		: FormFields<StructOf<F[K]>, `${P}${K}.`, All>;
};
