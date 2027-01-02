import type { Choices } from "#ui/types/Choices.ts";
import type { Constant, ElementOf, Fields, Fixed, IsCents, IsText, Key, KindOf, StructOf, Value } from "#ui/types/fieldKinds.ts";
import type { IsMoment, IsSecret, Look } from "#ui/types/fieldOptions.ts";
import type { IsAny } from "#ui/types/IsAny.ts";
import type { Needed } from "#ui/types/PropsFor.ts";

// A column of the file. It is no piece of the form, so it can't stand beside the fields, and a field can't stand among the columns.
export interface Column<out P extends string, out H extends string = string> {
	readonly "~column": P;
	readonly "~heading": H;
}

export interface Money {
	readonly currency: string;
	(value: number): string;
}

type WordFor<T> = Readonly<Record<T & Key, string>> & { readonly null?: string };
type Written<T> = [T] extends [number] ? Choices<T> | Money : Choices<T>;
type NoColumn<P extends string, TWhy extends string> = (heading: TWhy) => Column<P>;
type TooMuch = "One cell can't hold this: leave it out of the rows, or make it a text, a number, a day or a choice";
type Said<H extends string, TGiven extends readonly unknown[], TWords extends string> = TGiven extends readonly [unknown, ...unknown[]] ? H : TWords;
type WordsField<P extends string, T> = <const TGiven extends readonly [words?: WordFor<T>], const H extends string>(
	heading: Said<H, TGiven, `Say after the heading how the file writes ${T & Key}`>,
	...words: TGiven
) => Column<P, H>;
type MomentField<P extends string> = <const TGiven extends readonly [its?: { readonly zone: string }], const H extends string>(
	heading: Said<H, TGiven, "Add { zone } after the heading: the time zone in which the file is written">,
	...its: TGiven
) => Column<P, H>;

type MoneyField<P extends string> = <const TGiven extends readonly [money?: Money], const H extends string>(
	heading: Said<H, TGiven, 'Say the currency after the heading: euros, which is money("EUR") from @shivaedev/money/money.ts'>,
	...money: TGiven
) => Column<P, H>;

type OneField<P extends string, T> = IsAny<T> extends true ? NoColumn<P, TooMuch> : TypedField<P, T>;

type TypedField<P extends string, T> = [T] extends [boolean]
	? <const H extends string>(heading: H, words?: Readonly<Record<"false" | "true", string>>) => Column<P, H>
	: IsMoment<T> extends true
		? MomentField<P>
		: IsSecret<T> extends true
			? NoColumn<P, "A file is no place for a password">
			: IsCents<T> extends true
				? MoneyField<P>
				: IsText<T> extends true
					? <const H extends string>(heading: H, written?: Written<T>) => Column<P, H>
					: Fixed<T> extends true
						? WordsField<P, T>
						: NoColumn<P, TooMuch>;

type SeveralField<P extends string, T> =
	IsAny<T> extends true
		? NoColumn<P, TooMuch>
		: Fixed<T> extends true
			? WordsField<P, T>
			: [T] extends [Key]
				? <const H extends string>(heading: H, written?: Choices<T>) => Column<P, H>
				: NoColumn<P, TooMuch>;

type CellField<P extends string, S extends Fields[string]> = [KindOf<S>] extends [never]
	? [ElementOf<S>] extends [never]
		? OneField<P, Value<S["Type"]>>
		: SeveralField<P, ElementOf<S>>
	: NoColumn<P, "Nobody writes this into a file, such as the id of a photo">;

export type RowFields<F extends Fields, P extends string = ""> = {
	readonly [K in keyof F & string as Constant<F[K]["Type"]> extends true ? never : K]: [StructOf<F[K]>] extends [never]
		? CellField<`${P}${K}`, F[K]>
		: RowFields<StructOf<F[K]>, `${P}${K}.`>;
};

type PathsIn<C> = C extends Column<infer P> ? P : never;
type Ask<T> = [T] extends [never] ? string : T extends string ? `The rows need a column for ${T} as well` : never;
// A heading that stands there twice would read one column of the file into two fields, and a person who hears the lists could not tell them apart.
type Twice<C extends readonly unknown[], THeard extends string = never> = C extends readonly [Column<string, infer H>, ...infer More]
	? string extends H
		? Twice<More, THeard>
		: H extends THeard
			? H
			: Twice<More, H | THeard>
	: never;
type LabelFor<F extends Fields, C extends readonly unknown[]> = [Twice<C>] extends [never]
	? Ask<Exclude<Needed<F>, PathsIn<C[number]>>>
	: `Two columns are called ${Twice<C>}: give each a heading of its own`;
export type RowsField<TPiece, F extends Fields> = <const C extends readonly Column<string>[]>(
	label: LabelFor<F, C>,
	columns: (row: RowFields<F>) => C,
	look?: Look,
) => TPiece;
