import type { View } from "effect/ui";
import type { Content, Look } from "#Look.ts";

declare const needs: unique symbol;

export interface Column<out R> {
	readonly name: string;
	readonly [needs]?: R;
}

type Plain = number | string | null | undefined;
type AddWords = "Say how the value reads, after the heading: (value) => `…`";
type AddEachWord = 'Give each value a word, after the heading: { done: "Done", … }';

// A union such as "done" | "failed" is made for the code, so each of its values gets a word.
type Choice<V> = [V] extends [boolean] ? "false" | "true" : [V] extends [string] ? (string extends V ? never : V) : never;

type Show<Row, V, C> = (value: V, row: Row) => C;

type PlainField<M, Row, V> = <const C extends Content<M> = never>(
	name: string,
	words?: Look<M> | Show<Row, V, C>,
	look?: Look<M>,
) => Column<View.Requirements<C>>;
interface ShownField<M, Row, V> {
	<const C extends Content<M>>(name: string, words: Show<Row, V, C>, look?: Look<M>): Column<View.Requirements<C>>;
	// Never fits. A call without words has only this to be compared with, so the error reads as the hint.
	(name: AddWords): Column<never>;
}
interface ChoiceField<M, Row, V> {
	<const C extends Content<M> = never>(
		name: string,
		words: Readonly<Record<Choice<V>, string>> | Show<Row, V, C>,
		look?: Look<M>,
	): Column<View.Requirements<C>>;
	(name: AddEachWord): Column<never>;
}

type Field<M, Row, V> = [Choice<V>] extends [never] ? ([V] extends [Plain] ? PlainField<M, Row, V> : ShownField<M, Row, V>) : ChoiceField<M, Row, V>;

export type Fields<M, Row> = { readonly [K in keyof Row & string]-?: Field<M, Row, NonNullable<Row[K]>> };

export interface Own<M, Row> {
	<const C extends Content<M> | number>(name: string, value: (row: Row) => C, look?: Look<M>): Column<View.Requirements<C>>;
	<V, const C extends Content<M>>(
		name: string,
		value: (row: Row) => V,
		words: (value: NonNullable<V>, row: Row) => C,
		look?: Look<M>,
	): Column<View.Requirements<C>>;
}
