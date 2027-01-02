import type { Suggests } from "@shivaedev/kit/suggesting/Suggests.ts";
import type { Sets, Typing } from "#ui/types/fieldOptions.ts";

// `more` is found by typing as well, and stands beside the word where there are so many choices that somebody types to find one.
export type Choices<T, TWord extends string = string> = readonly (readonly [value: T, word: TWord, more?: string])[];

// Words by number are for a schema that lists its numbers. Of any other number nobody can say that each has its word.
type NotWords = Readonly<Record<number, 'Write the choices as pairs: [[1, "1 star"], [2, "2 stars"]]'>>;

export type Typed<T, All> = Choices<T> | TextLook<T, All>;
export interface TextLook<T, All> extends NotWords, Sets<T, All>, Typing {
	readonly null?: 'Write the choices as pairs: [[null, "None"], …]';
	readonly suggests?: ([NonNullable<T>] extends [string] ? Suggests : "Only a text has suggestions, and this is a number") | undefined;
}
