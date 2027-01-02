import type { Brand, Duration } from "effect";
import type { Amount } from "#amount.ts";

declare const needs: unique symbol;
declare const oneUnitPerChart: unique symbol;

export interface Mark<in Row, out A> {
	readonly name: string;
	readonly [oneUnitPerChart]?: A;
	readonly [needs]: (row: Row) => void;
}

interface Colored {
	readonly color?: string | undefined;
}
export interface Look<in Row> extends Colored {
	readonly unfinished?: ((row: Row) => boolean | null | undefined) | undefined;
}
export interface LineLook<in Row> extends Look<Row> {
	readonly dashed?: boolean | undefined;
	readonly step?: boolean | undefined;
}

type Cents = Brand.Branded<number, "@shivaedev/money/Cents">;
type AddMoney = 'Say the currency beside `label`: words: euros, which is money("EUR") from @shivaedev/money/money.ts';
type Missing = false | null | undefined;
// Every type but `unknown`. TypeScript puts that for V in a call with another mistake in it, which is then told alone.
type Anything = bigint | boolean | number | object | string | symbol | null | undefined;
type Unit<V, Says> = [V] extends [Cents]
	? [Says] extends [never]
		? AddMoney
		: number
	: [V] extends [number]
		? number
		: [V] extends [Duration.Duration]
			? Duration.Duration
			: [V] extends [Amount]
				? "Draw only numbers or only Durations"
				: "Only a number or a Duration can be drawn";
type Read<V, Says> = [Anything] extends [V] ? never : Unit<Exclude<V, Missing>, Says>;
type EitherEnd<V> = V extends readonly [infer One, infer Other] ? One | Other : V;

// A signature that never fits: TypeScript then prints the hint and not what the types look like inside.
type Hint<Row, Words extends string> = (name: Words, value?: object | ((row: Row) => unknown), look?: object) => Mark<Row, never>;
type Refused<Row, Words extends string> = Hint<Row, Words> & Readonly<Required<Record<keyof Row & string, Hint<Row, Words>>>>;

type Field<Row, V, L, Says> = [Unit<V, Says>] extends [AddMoney]
	? Hint<Row, AddMoney>
	: [V] extends [Amount]
		? (name: string, look?: L) => Mark<Row, Unit<V, Says>>
		: Hint<Row, "Only a number or a Duration can be drawn">;
type NoSuchField<Row> = Readonly<Record<Exclude<keyof CallableFunction, keyof Row | symbol>, Hint<Row, "The rows have no such field">>>;
type Fields<Row, L, Says> = NoSuchField<Row> & { readonly [K in keyof Row & string]-?: Field<Row, NonNullable<Row[K]>, L, Says> };

type Drawn<Row, L, Says> = (<V extends Anything>(name: string, value: (row: Row) => V, look?: L) => Mark<Row, Read<V, Says>>) & Fields<Row, L, Says>;
type Bars<Row, Says> = (<const V extends Anything>(name: string, value: (row: Row) => V, look?: Look<Row>) => Mark<Row, Read<EitherEnd<V>, Says>>) &
	Fields<Row, Look<Row>, Says>;
type Band<Row, Says> = <One extends Anything, Other extends Anything>(
	name: string,
	ends: (row: Row) => Missing | readonly [one: One, other: Other],
	look?: Colored,
) => Mark<Row, Read<One | Other, Says>>;

type Upright<Row, Sideways, Then> = [Sideways] extends [false | undefined] ? Then : Refused<Row, "Only bars lie sideways">;
type FromZero<Row, Zero, Then> = [Zero] extends [false] ? Refused<Row, "Its size is read from zero, so leave out `zero` or draw a line"> : Then;
type Even<Row, At, Then> = [At] extends [never] ? Then : Refused<Row, "Bars stand side by side, so leave out `at` or draw a line">;

export interface Marks<Row, Zero, At, Sideways, Says> {
	readonly area: Upright<Row, Sideways, FromZero<Row, Zero, Drawn<Row, Look<Row>, Says>>>;
	readonly band: Upright<Row, Sideways, Band<Row, Says>>;
	readonly bar: FromZero<Row, Zero, Even<Row, At, Bars<Row, Says>>>;
	readonly dots: Upright<Row, Sideways, Drawn<Row, Look<Row>, Says>>;
	readonly line: Upright<Row, Sideways, Drawn<Row, LineLook<Row>, Says>>;
}
