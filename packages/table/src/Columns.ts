import type { Brand } from "effect";
import type { View } from "effect/ui";
import type { Column } from "#Column.ts";
import type { Content, Look } from "#Look.ts";

// The values that stand for something in the code, such as "done" | "failed" or true and false. A text or an id is none.
type Codes<V> = V extends true ? "true" : V extends false ? "false" : V extends string ? (Record<never, 1> extends Record<V, 1> ? never : V) : never;
type Unread<V> = 0 extends 1 & V ? never : V extends Capitalize<string> | `${string} ${string}` ? never : V extends string ? Codes<V> : never;

type AddWords = "Say how the value reads, after the heading: (value) => `…`";
type Cents = Brand.Branded<number, "@shivaedev/money/Cents">;
type AddMoney = 'Say the currency after the heading: euros, which is money("EUR") from @shivaedev/money/money.ts';
interface GiveEachValueItsWordAfterTheHeading<K extends string> {
	readonly never: K;
}
type WordForEach<K extends string> = Readonly<Record<K, string>>;
type SayHowItReads<Row, V, C> = (value: V, row: Row) => C;
type TextOrElseSayHowItReads<M> = Content<M> | number;

// One signature for each number of arguments, and a first one that never fits: TypeScript then prints the hint in its name
// and never "No overload matches this call".
interface TextField<M, Row, V> {
	(name: string): Column<never>;
	<const C extends Content<M> = never>(name: string, words: Look<M> | SayHowItReads<Row, V, C>): Column<View.Requirements<C>>;
	<const C extends Content<M>>(name: string, words: SayHowItReads<Row, V, C>, look: Look<M>): Column<View.Requirements<C>>;
}
interface ShownField<M, Row, V, Words extends string = AddWords> {
	(name: Words): Column<never>;
	<const C extends Content<M>>(name: string, words: SayHowItReads<Row, V, C>, look?: Look<M>): Column<View.Requirements<C>>;
}
interface CodeField<M, Row, V, K extends string> {
	(name: GiveEachValueItsWordAfterTheHeading<K>): Column<never>;
	<const C extends Content<M> = never>(name: string, words: WordForEach<K> | SayHowItReads<Row, V, C>, look?: Look<M>): Column<View.Requirements<C>>;
}

type Field<M, Row, V> = 0 extends 1 & V
	? ShownField<M, Row, V>
	: [V] extends [Cents]
		? ShownField<M, Row, V, AddMoney>
		: [V] extends [readonly (number | string)[]]
			? TextField<M, Row, V>
			: [V] extends [boolean | number | string]
				? [Codes<V>] extends [never]
					? TextField<M, Row, V>
					: [V] extends [boolean | string]
						? CodeField<M, Row, V, Codes<V>>
						: ShownField<M, Row, V>
				: ShownField<M, Row, V>;

type Fields<M, Row> = { readonly [K in keyof Row & string]-?: Field<M, Row, NonNullable<Row[K]>> };

type WordsOrSay<Row, V, C> =
	(unknown extends V ? WordForEach<string> : [Codes<V>] extends [never] ? never : WordForEach<Codes<V>>) | SayHowItReads<Row, NonNullable<V>, C>;
type LookFor<M, V> = unknown extends V
	? Look<M>
	: [V] extends [Cents]
		? never
		: [V] extends [TextOrElseSayHowItReads<M>]
			? [Unread<V>] extends [never]
				? Look<M>
				: never
			: never;
type HeadingFor<C> = [unknown] extends [C]
	? string
	: [C] extends [never]
		? string
		: [C] extends [Cents]
			? AddMoney
			: C extends readonly string[]
				? number extends C["length"]
					? AddWords
					: string
				: [Unread<C>] extends [never]
					? string
					: GiveEachValueItsWordAfterTheHeading<Unread<C>>;

interface WorkedOut<M, Row> {
	<const C extends TextOrElseSayHowItReads<M>>(name: HeadingFor<C>, value: (row: Row) => C): Column<View.Requirements<C>>;
	<V, const C extends Content<M> = never>(
		name: string,
		value: (row: Row) => V,
		words: LookFor<M, V> | WordsOrSay<Row, V, C>,
	): Column<View.Requirements<C> | View.Requirements<V>>;
	<V, const C extends Content<M> = never>(
		name: string,
		value: (row: Row) => V,
		words: WordsOrSay<Row, V, C>,
		look: Look<M>,
	): Column<View.Requirements<C>>;
}

type NoSuchField<Row> = Readonly<Record<Exclude<keyof CallableFunction, keyof Row | symbol>, (name: "The rows have no such field") => Column<never>>>;

export type Columns<M, Row> = Fields<M, Row> & NoSuchField<Row> & WorkedOut<M, Row>;
