import type { DateTime, Redacted } from "effect";
import type { Value } from "#ui/types/fieldKinds.ts";

export interface Look {
	readonly hint?: string | undefined;
	readonly label?: "hidden";
}

export interface Sets<T, All> {
	readonly sets?: (value: T) => Partial<All>;
}

export interface Typing extends Look {
	readonly autocomplete?: "email" | "name" | "one-time-code" | "username";
	// In a text of several lines, as in a chat: Enter saves, and Shift with Enter starts a new line.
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
