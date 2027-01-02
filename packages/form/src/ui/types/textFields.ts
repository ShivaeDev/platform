import type { TextLook } from "#ui/types/Choices.ts";
import type { Look, Looks, Sets } from "#ui/types/fieldOptions.ts";
import type { Piece } from "#ui/types/Shows.ts";

// A row that somebody is still writing may lack its key or its name, so a pair with `undefined` in it is not offered.
export type Pairs<T> = readonly (readonly [value: T | undefined, word: string | undefined, more?: string | undefined])[];

// One signature, because of two an error names only the last, and the pairs that a page makes with `map` would be read as plain arrays.
export type TextField<P extends string, T, All> = null extends T
	? <const G extends Pairs<T> | TextLook<T, All>>(label: NoWayBack<G, TextLook<T, All>>, given?: G, more?: Look & Looks<T> & Sets<T, All>) => Piece<P>
	: (label: string, given?: Pairs<T> | TextLook<T, All>, more?: Look & Looks<T> & Sets<T, All>) => Piece<P>;
type NoWayBack<G, TLook> = G extends readonly (readonly [infer V, ...unknown[]])[]
	? null extends V
		? string
		: 'Say what it is called when nothing is picked: [[null, "None"], …]'
	: [Exclude<keyof G, keyof TLook>] extends [never]
		? string
		: `No text has an option ${Exclude<keyof G, keyof TLook> & string}`;
