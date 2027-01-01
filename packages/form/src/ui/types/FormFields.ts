import type { Schema } from "effect";
import type { View } from "effect/ui";
import type { CaseFields, CaseNames } from "#ui/types/CaseFields.ts";
import type { Constant, ElementOf, Fields, Fixed, IsText, Key, KindOf, Optional, StructOf, Value } from "#ui/types/fieldKinds.ts";
import type { Choices, IsMoment, IsSecret, Look, Looks, MomentField, SecretField, Sets, Typing } from "#ui/types/fieldOptions.ts";
import type { Own } from "#ui/types/ownControl.ts";
import type { Needed } from "#ui/types/PropsFor.ts";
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
type TextField<P extends string, T, All> = (
	label: string,
	given?: Choices<T> | (NotWords & Sets<T, All> & Typing),
	more?: Look & Looks<T> & Sets<T, All>,
) => Piece<P>;

// Words by number are for a schema that lists its numbers. Of any other number nobody can say that each has its word.
type NotWords = Readonly<Record<number, 'Write the choices as pairs: [[1, "1 star"], [2, "2 stars"]]'>>;

type NoControl<P extends string> = (label: "No control fits this by itself: write .draw(label, control)") => Piece<P>;

type ItemsField<P extends string, T> =
	Fixed<T> extends true
		? (label: string, words: Readonly<Record<T & Key, string>>, look?: Look & Looks<T>) => Piece<P>
		: [T] extends [Key]
			? (label: string, given?: Choices<T> | Look, look?: Look & Looks<T>) => Piece<P>
			: IsMoment<T> extends true
				? (label: string, choices: Choices<T>, look?: Look) => Piece<P>
				: NoControl<P>;

type SingleField<P extends string, S extends Fields[string], All, T = S["Type"]> = [Value<T>] extends [boolean]
	? (label: string, more?: Look & Sets<boolean, All>) => Piece<P>
	: IsMoment<T> extends true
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
					: NoControl<P>;

type Labelled<P extends string, S extends Fields[string], All> = [KindOf<S>] extends [never]
	? Implied<P, S, All>
	: (label: NobodyTypes<KindOf<S>>) => Piece<P>;

type NobodyTypes<Kind> = Kind extends `${infer Name} by ${infer Control}` ? `Nobody types a ${Name}: write .draw(label, ${Control})` : never;

type Implied<P extends string, S extends Fields[string], All> = [CaseNames<S>] extends [never]
	? [ElementOf<S>] extends [never]
		? SingleField<P, S, All>
		: ItemsField<P, ElementOf<S>>
	: CasesField<P, S>;

interface Read<out T> {
	readonly theirs: T | null | undefined;
	readonly value: T | undefined;
}

export type FormFields<F extends Fields, P extends string = "", All = Schema.Struct.Type<F>> = {
	readonly [K in keyof F & string as Constant<F[K]["Type"]> extends true ? never : K]: [StructOf<F[K]>] extends [never]
		? Labelled<`${P}${K}`, F[K], All> & { readonly draw: Draw<`${P}${K}`, F[K]["Type"], KindOf<F[K]>> } & Read<F[K]["Type"]>
		: FormFields<StructOf<F[K]>, `${P}${K}.`, All>;
};
