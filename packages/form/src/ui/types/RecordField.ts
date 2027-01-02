import type { Schema } from "effect";
import type { FormFields } from "#ui/types/FormFields.ts";
import type { Fields, Fixed, Key, Optional, Present, StructOf } from "#ui/types/fieldKinds.ts";
import type { Look } from "#ui/types/fieldOptions.ts";
import type { Contents, Each, PartView, Says, Undrawn } from "#ui/types/partFields.ts";
import type { RowsOfStruct } from "#ui/types/RowsByHand.ts";
import type { RowOf } from "#ui/types/rowsSoFar.ts";
import type { Left, Piece } from "#ui/types/Shows.ts";
import type { Pairs } from "#ui/types/textFields.ts";

type Missing<S> = S extends Fields[string] ? (null extends S["Type"] ? true : Optional<S>) : false;
interface Table extends Fields {
	readonly key: Schema.Top;
	readonly value: Schema.Top;
}

export type TableOf<S> = [Present<S>] extends [never]
	? never
	: Present<S> extends Schema.$Record<infer K extends Schema.Record.Key, infer V extends Schema.Top>
		? true extends Fixed<K["Type"]> & Missing<S>
			? never
			: { readonly key: K; readonly value: V }
		: never;

type PartOf<V extends Fields[string]> = Missing<V> extends true ? StructOf<Present<V>> : StructOf<V>;
type LineOf<V extends Fields[string]> = StructOf<RowOf<V>>;

type After<Field> = Field extends { readonly value: (label: never, ...after: infer More extends readonly unknown[]) => unknown } ? More : never;

type Keys<K extends Schema.Top> = Fixed<K["Type"]> extends true ? Readonly<Record<K["Type"] & Key, string>> : Pairs<K["Type"]>;
// What is inferred may hold more than it has to, so a word for a key that the schema lacks is told in the label.
type Odd<T extends Table, G> = G extends readonly unknown[] ? never : Exclude<keyof G, T["key"]["Type"]> & string;
type Label<T extends Table, G, TLack = never> = [Odd<T, G>] extends [never] ? Says<TLack> : `The schema has no key ${Odd<T, G>}`;

type OfParts<P extends string, T extends Table, F extends Fields> = <const G extends Keys<T["key"]>, const C extends Contents>(
	label: Label<T, G, Undrawn<F, C>>,
	keys: G,
	view: PartView<F, C>,
	look?: Look,
) => Piece<P, Left<Each<C>>>;
type OfLines<P extends string, T extends Table, F extends Fields> = <const G extends Keys<T["key"]>, const C extends Contents>(
	label: Label<T, G, Undrawn<F, C>>,
	keys: G,
	one: string,
	row: PartView<F, C>,
	look?: Look,
) => Piece<P, Left<Each<C>>>;
type OfField<P extends string, T extends Table, A extends readonly unknown[]> = <const G extends Keys<T["key"]>>(
	label: Label<T, G>,
	keys: G,
	...after: A
) => Piece<P>;

type TooLittle<P extends string, TMore extends string> = (label: `Say after the label what each key is called${TMore}`, keys?: unknown) => Piece<P>;
// Where the keys are all that it takes, it takes one argument here, because of two that fit in number the compiler would say only that neither does.
type OfOne<P extends string, T extends Table, A extends readonly unknown[]> = OfField<P, T, A> &
	([] extends A ? (label: "Say after the label what each key is called") => Piece<P> : TooLittle<P, ", and then what each value is called">);
type EachKey<P extends string, T extends Table> = [PartOf<T["value"]>] extends [never]
	? [LineOf<T["value"]>] extends [never]
		? OfOne<P, T, After<FormFields<{ readonly value: T["value"] }>>>
		: OfLines<P, T, LineOf<T["value"]>> & TooLittle<P, ", then what one row of its list is called, and then its fields">
	: OfParts<P, T, PartOf<T["value"]>> & TooLittle<P, ", and then its fields: (day) => [day.opens(…), …]">;

type Adds =
	'Say after the label what one row is called, and what stands in it: ("Costs", "Cost", (cost) => [cost.key("Item", items), cost.value(…)]). For a field for each key write .each(label, [[key, word], …])';
type NobodyAdds<P extends string> = (
	label: "The schema lists the keys: write .each(label, { key: word, … })",
	...more: readonly unknown[]
) => Piece<P>;

export type RecordField<P extends string, T extends Table> = (Fixed<T["key"]["Type"]> extends true ? NobodyAdds<P> : RowsOfStruct<P, T, Adds>) & {
	readonly each: EachKey<P, T>;
};
