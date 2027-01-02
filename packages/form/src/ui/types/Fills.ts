import type { Schema } from "effect";
import type { Fields, Present } from "#ui/types/fieldKinds.ts";

// A page seldom knows that a list it hands over is not empty, and the schema says so beside the field when it is.
type MayBeEmpty<T> = T extends readonly [infer Each, ...(infer Each)[]] ? readonly Each[] : T;

// Of a table a button may fill some keys, and `undefined` empties one.
type Fill<S, T> = [Present<S>] extends [never]
	? MayBeEmpty<T>
	: Present<S> extends Schema.$Record<Schema.Record.Key, infer V extends Schema.Top>
		? { readonly [K in keyof NonNullable<T>]?: V["Type"] | undefined } | Extract<T, null | undefined>
		: MayBeEmpty<T>;

export type Fills<F extends Fields, All = Schema.Struct.Type<F>> = { readonly [K in keyof All]?: Fill<F[K & keyof F], All[K]> };
