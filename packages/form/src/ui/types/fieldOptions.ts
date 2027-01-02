import type { DateTime, Redacted } from "effect";
import type { View } from "effect/ui";
import type { Fits, Lacking } from "@shivaedev/kit/needs.ts";
import type { Said as Words } from "@shivaedev/kit/Said.ts";
import type { Choices } from "#ui/types/Choices.ts";
import type { Fills } from "#ui/types/Fills.ts";
import type { Value } from "#ui/types/fieldKinds.ts";

export interface Look {
	readonly hint?: Words;
	readonly label?: "hidden";
}

export interface Looks<T> {
	readonly looks?: (value: T) => string | View.Children<never, never> | View.Content<never, never>;
}

export interface Sets<T, All> {
	// What stands there until somebody types, such as an address made from the name. What a record holds stays.
	readonly follows?: Value<T> | null | undefined;
	readonly sets?: (value: T) => Fills<All>;
}

export interface Typing extends Look {
	readonly autocomplete?: "email" | "name" | "one-time-code" | "username";
	readonly enter?: "saves" | undefined;
	readonly placeholder?: string;
}

// What a field cannot do without stands in the type of its label, so the first line of the error says what to add.
type SaysPassword = 'Add { autocomplete: "current-password" } after the label or in its place, or "new-password" where somebody chooses one';
type SaysZone = "Add { zone } after the label or in its place: the time zone of the person who reads this date and time";

interface Secret<TAutocomplete> extends Look {
	readonly autocomplete: Fits<TAutocomplete, "current-password" | "new-password" | "off">;
}
interface Zoned<TZone> extends Look {
	readonly zone: Fits<TZone, string>;
}
export interface SecretField<TPiece> {
	<const TAutocomplete = never>(label: Lacking<TAutocomplete, SaysPassword> | Secret<TAutocomplete>, more?: Secret<TAutocomplete>): TPiece;
	(this: SaysPassword): TPiece;
}
export interface MomentField<T, TPiece> {
	<TZone = never, TWord extends string = never>(
		label: Lacking<TWord | TZone, SaysZone> | Zoned<TZone>,
		more?: Zoned<TZone> | Choices<T, TWord>,
	): TPiece;
	(this: SaysZone): TPiece;
}

export type IsMoment<T> = [Value<T>] extends [Date] | [DateTime.Utc] ? true : false;
export type IsSecret<T> = [Value<T>] extends [Redacted.Redacted<string>] ? true : false;
