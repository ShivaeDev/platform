import type { DateTime, Redacted } from "effect";
import type { View } from "effect/ui";
import type { Said as Words } from "@shivaedev/kit/Said.ts";
import type { Value } from "#ui/types/fieldKinds.ts";

export interface Look {
	readonly hint?: Words;
	readonly label?: "hidden";
}

// What a choice shows in place of its word, which a screen reader still says.
export interface Looks<T> {
	readonly looks?: (value: T) => string | View.Children<never, never> | View.Content<never, never>;
}

export interface Sets<T, All> {
	readonly sets?: (value: T) => Partial<All>;
}

export interface Typing extends Look {
	readonly autocomplete?: "email" | "name" | "one-time-code" | "username";
	readonly enter?: "saves" | undefined;
	readonly placeholder?: string;
}

interface Secret extends Look {
	readonly autocomplete: "current-password" | "new-password" | "off";
}

interface Zoned extends Look {
	readonly zone: string;
}

export type Choices<T> = readonly (readonly [value: T, word: string])[];

// What a field cannot do without stands in the type of its label, so the first line of the error says what to add.
type Said<TGiven extends readonly unknown[], TWords extends string> = TGiven extends readonly [unknown, ...unknown[]] ? string : TWords;

type SaysPassword = 'Add { autocomplete: "current-password" } after the label, or "new-password" where somebody chooses one';
type SaysZone = "Add { zone } after the label: the time zone of the person who reads this date and time";

export type SecretField<TPiece> = <const TGiven extends readonly [more?: Secret]>(label: Said<TGiven, SaysPassword>, ...more: TGiven) => TPiece;
export type MomentField<T, TPiece> = <const TGiven extends readonly [more?: Zoned | Choices<T>]>(
	label: Said<TGiven, SaysZone>,
	...more: TGiven
) => TPiece;

export type IsMoment<T> = [Value<T>] extends [Date] | [DateTime.Utc] ? true : false;
export type IsSecret<T> = [Value<T>] extends [Redacted.Redacted<string>] ? true : false;
