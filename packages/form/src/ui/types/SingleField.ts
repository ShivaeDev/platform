import type { From } from "#ui/from.ts";
import type { Choices } from "#ui/types/Choices.ts";
import type { DayField, DaysField, IsDay, IsDays } from "#ui/types/dayFields.ts";
import type { ElementOf, Fields, Fixed, IsText, ItemOf, Key, Open, Optional, Present, StructOf, Value } from "#ui/types/fieldKinds.ts";
import type { IsMoment, IsSecret, Look, Looks, MomentField, SecretField, Sets } from "#ui/types/fieldOptions.ts";
import type { IsAny } from "#ui/types/IsAny.ts";
import type { Piece } from "#ui/types/Shows.ts";
import type { Offers, TextField } from "#ui/types/textFields.ts";

type Words<TNames extends Key> = Readonly<Partial<Record<TNames, string>>>;

// Without a label of its own a field takes its options first. Words there would be read as options, so the error says where they stand.
type WordsFirst<T> = Readonly<
	Partial<
		Record<
			Exclude<T & Key, keyof Look | keyof Looks<T> | keyof Sets<T, unknown>>,
			'The words of a choice stand after its label: fields.kind("Kind", { … })'
		>
	>
>;
export type Empty<S extends Fields[string]> = null extends S["Type"] ? null : Optional<S> extends true ? null : never;

type NoCases<P extends string> = (
	label: 'The form tells cases apart by a word in each, such as kind: Schema.Literal("a")',
	...more: readonly unknown[]
) => Piece<P>;
type Structs<S> = Present<S> extends { readonly members: readonly (infer Member)[] } ? StructOf<Member> : never;
type Refused<P extends string, S> = [Structs<S>] extends [never] ? NoControl<P> : NoCases<P>;
export type NoControl<P extends string> = (
	label: "No control fits this by itself: write .draw(label, control)",
	...more: readonly unknown[]
) => Piece<P>;

export type ItemsField<P extends string, S, T = ElementOf<S>> = IsAny<T> extends true ? NoControl<P> : TypedItemsField<P, S, T>;
type TypedItemsField<P extends string, S, T> =
	Fixed<T> extends true
		? (label?: string | (Look & Looks<T> & WordsFirst<T>), words?: Words<T & Key>, look?: Look & Looks<T>) => Piece<P>
		: [T] extends [Key]
			? <R = never>(label?: string | Look, given?: From<T, R> | Offers<T> | Look, look?: Look & Looks<T>) => Piece<P, NoInfer<R>>
			: IsMoment<T> extends true
				? (label: string, choices: Choices<T>, look?: Look) => Piece<P>
				: Refused<P, ItemOf<Present<S>>>;

export type SingleField<P extends string, S extends Fields[string], All, T = S["Type"]> =
	IsAny<T> extends true ? NoControl<P> : TypedField<P, S, All, T>;

type TypedField<P extends string, S extends Fields[string], All, T> = [Value<T>] extends [boolean]
	? null extends T
		? (label?: string | (Look & Looks<T> & Sets<T, All>), words?: Words<"false" | "null" | "true">, more?: Look & Looks<T> & Sets<T, All>) => Piece<P>
		: (label?: string | (Look & Sets<boolean, All>), more?: Look & Sets<boolean, All>) => Piece<P>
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
							label?: string | (Look & Looks<Value<T> | Empty<S>> & Sets<T, All> & WordsFirst<Value<T>>),
							words?: Words<Extract<Value<T>, Key> | Open<S>>,
							more?: Look & Looks<Value<T> | Empty<S>> & Sets<T, All>,
						) => Piece<P>
					: Refused<P, S>;
