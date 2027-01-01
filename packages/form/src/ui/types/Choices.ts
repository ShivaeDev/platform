import type { Sets, Typing } from "#ui/types/fieldOptions.ts";

export type Choices<T, TWord extends string = string> = readonly (readonly [value: T, word: TWord])[];

// Words by number are for a schema that lists its numbers. Of any other number nobody can say that each has its word.
type NotWords = Readonly<Record<number, 'Write the choices as pairs: [[1, "1 star"], [2, "2 stars"]]'>>;

export type Typed<T, All> = Choices<T> | (NotWords & Sets<T, All> & Typing);
