import type { Schema } from "effect";
import type { View } from "effect/ui";
import type { Day } from "@shivaedev/kit/calendar/Day.ts";
import type { CaseNames } from "#ui/types/CaseFields.ts";
import type { Choices } from "#ui/types/Choices.ts";
import type { CasesField } from "#ui/types/caseViews.ts";
import type { DayField, DaysField, IsDay, IsDays } from "#ui/types/dayFields.ts";
import type { Fills } from "#ui/types/Fills.ts";
import type {
	Constant,
	ElementOf,
	Fields,
	Fixed,
	IsText,
	ItemOf,
	Key,
	KindOf,
	Open,
	Optional,
	Present,
	StructOf,
	Value,
} from "#ui/types/fieldKinds.ts";
import type { IsMoment, IsSecret, Look, Looks, MomentField, SecretField, Sets } from "#ui/types/fieldOptions.ts";
import type { IsAny } from "#ui/types/IsAny.ts";
import type { Own } from "#ui/types/ownControl.ts";
import type { GroupField, MaybeField } from "#ui/types/partFields.ts";
import type { RecordField, TableOf } from "#ui/types/RecordField.ts";
import type { RowsField } from "#ui/types/RowFields.ts";
import type { RowsByHand } from "#ui/types/RowsByHand.ts";
import type { Adds, Held, RowOf } from "#ui/types/rowsSoFar.ts";
import type { Piece, ShownIn, Shows } from "#ui/types/Shows.ts";
import type { Pairs, TextField } from "#ui/types/textFields.ts";

type Inside<C> = View.Requirements<C extends readonly unknown[] ? C[number] : C>;
type Draw<P extends string, T, Kind> = <const C extends View.Content<never, unknown> | View.Children<never>>(
	label: string,
	control: (field: Own<T, [Kind] extends [never] ? "text" : Kind>) => C,
	look?: Look,
) => Piece<P | ShownIn<Inside<C>>, Exclude<Inside<C>, Shows<string>>>;

type Empty<S extends Fields[string]> = null extends S["Type"] ? null : Optional<S> extends true ? null : never;

type NoCases<P extends string> = (
	label: 'The form tells cases apart by a word in each, such as kind: Schema.Literal("a")',
	...more: readonly unknown[]
) => Piece<P>;
type Structs<S> = Present<S> extends { readonly members: readonly (infer Member)[] } ? StructOf<Member> : never;
type Refused<P extends string, S> = [Structs<S>] extends [never]
	? Present<S> extends Schema.$Record<Schema.Record.Key, Schema.Top>
		? MissingTable<P> & { readonly each: MissingTable<P> }
		: NoControl<P>
	: NoCases<P>;
type MissingTable<P extends string> = (
	label: "A table whose keys the schema lists is always there: write Schema.optionalKey around its value, and not around Schema.Record",
	...more: readonly unknown[]
) => Piece<P>;
type NoControl<P extends string> = (label: "No control fits this by itself: write .draw(label, control)", ...more: readonly unknown[]) => Piece<P>;

type ItemsField<P extends string, S, T = ElementOf<S>> = IsAny<T> extends true ? NoControl<P> : TypedItemsField<P, S, T>;
type TypedItemsField<P extends string, S, T> =
	Fixed<T> extends true
		? (label: string, words: Readonly<Record<T & Key, string>>, look?: Look & Looks<T>) => Piece<P>
		: [T] extends [Key]
			? (label: string, given?: Pairs<T> | Look, look?: Look & Looks<T>) => Piece<P>
			: IsMoment<T> extends true
				? (label: string, choices: Choices<T>, look?: Look) => Piece<P>
				: Refused<P, ItemOf<Present<S>>>;

type SingleField<P extends string, S extends Fields[string], All, T = S["Type"]> = IsAny<T> extends true ? NoControl<P> : TypedField<P, S, All, T>;

type TypedField<P extends string, S extends Fields[string], All, T> = [Value<T>] extends [boolean]
	? null extends T
		? (label: string, words: Readonly<Record<"false" | "null" | "true", string>>, more?: Look & Looks<T> & Sets<T, All>) => Piece<P>
		: (label: string, more?: Look & Sets<boolean, All>) => Piece<P>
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
			: IsText<Value<T>> extends true
				? TextField<P, T, All>
				: [Value<T>] extends [Key]
					? (
							label: string,
							words: Readonly<Record<Extract<Value<T>, Key> | Open<S>, string>>,
							more?: Look & Looks<Value<T> | Empty<S>> & Sets<T, All>,
						) => Piece<P>
					: Refused<P, S>;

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

// A group of fields that may be missing. One that is there but `undefined` can't be sent as nothing, so it is none.
type MaybeStruct<S extends Fields[string]> = [Empty<S>] extends [never] ? never : StructOf<Present<S>>;
type Implied<P extends string, S extends Fields[string], All> = [CaseNames<S>] extends [never]
	? [ElementOf<S>] extends [never]
		? [MaybeStruct<S>] extends [never]
			? SingleField<P, S, All>
			: MaybeField<P, MaybeStruct<S>>
		: ItemsField<P, S>
	: CasesField<P, S>;

type FromFile<P extends string, F extends Fields> = [F] extends [never] ? unknown : { readonly fromFile: RowsField<Piece<P>, F> };

interface Read<out T, out V = T | undefined> {
	readonly theirs: T | null | undefined;
	readonly value: V;
}
export type FormFields<F extends Fields, P extends string = "", All = Fills<F>> = {
	readonly [K in keyof F & string as true extends Constant<F[K]["Type"]> ? never : K]: IsAny<F[K]> extends true
		? F[K]
		: [StructOf<F[K]>] extends [never]
			? ([RowOf<F[K]>] extends [never]
					? [TableOf<F[K]>] extends [never]
						? SpanInTwo<F, K> extends true
							? OneField<`${P}${K}`>
							: Labelled<`${P}${K}`, F[K], All>
						: RecordField<`${P}${K}`, TableOf<F[K]>>
					: FromFile<`${P}${K}`, StructOf<RowOf<F[K]>>> & Adds<RowOf<F[K]>> & RowsByHand<`${P}${K}`, RowOf<F[K]>>) & {
					readonly draw: Draw<`${P}${K}`, F[K]["Type"], KindOf<F[K]>>;
				} & ([RowOf<F[K]>] extends [never] ? Read<F[K]["Type"]> : Read<F[K]["Type"], Held<F[K]>>)
			: FormFields<StructOf<F[K]>, `${P}${K}.`, All> & GroupField<`${P}${K}`, StructOf<F[K]>>;
};
