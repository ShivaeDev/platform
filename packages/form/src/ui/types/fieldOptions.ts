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

// What a choice shows in place of its word, which a screen reader still says.
export interface Looks<T> {
	readonly looks?: (value: T) => string | View.Children<never, never> | View.Content<never, never>;
}

export interface Sets<T, All> {
	readonly sets?: (value: T) => Fills<All>;
}

export interface Typing extends Look {
	readonly autocomplete?: "email" | "name" | "one-time-code" | "username";
	readonly enter?: "saves" | undefined;
	readonly placeholder?: string;
}

// What a field cannot do without stands in the type of its label, so the first line of the error says what to add.
type SaysPassword = 'Add { autocomplete: "current-password" } after the label, or "new-password" where somebody chooses one';
type SaysZone = "Add { zone } after the label: the time zone of the person who reads this date and time";

interface Secret<TAutocomplete> extends Look {
	readonly autocomplete: Fits<TAutocomplete, "current-password" | "new-password" | "off">;
}
interface Zoned<TZone> extends Look {
	readonly zone: Fits<TZone, string>;
}
export type SecretField<TPiece> = <const TAutocomplete = never>(label: Lacking<TAutocomplete, SaysPassword>, more?: Secret<TAutocomplete>) => TPiece;
export type MomentField<T, TPiece> = <TZone = never, TWord extends string = never>(
	label: Lacking<TWord | TZone, SaysZone>,
	more?: Zoned<TZone> | Choices<T, TWord>,
) => TPiece;

export type IsMoment<T> = [Value<T>] extends [Date] | [DateTime.Utc] ? true : false;
export type IsSecret<T> = [Value<T>] extends [Redacted.Redacted<string>] ? true : false;
