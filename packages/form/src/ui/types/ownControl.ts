import type { Html } from "effect/ui/html";
import type { FieldAttributes } from "@shivaedev/kit/fieldNotes.ts";
import type { Key, Value } from "#ui/types/fieldKinds.ts";

export type Edit = (now: readonly string[], before: readonly string[]) => readonly string[];

type EditOf<T> = [T] extends [Key | readonly Key[]] ? Edit : never;

interface Control<out T, in Held, out Kind, out M> {
	readonly "~kind"?: Kind;
	readonly attributes: FieldAttributes;
	readonly h: Html.H<M>;
	readonly many: [Value<T>] extends [readonly unknown[]] ? true : false;
	readonly place: string;
	readonly readOnly: boolean;
	// Makes the message for the control's event: the value that stands in the field from then on, where `null` empties it, or a function that gets
	// the texts that stand there `now` and those that stood there `before` somebody touched the form.
	readonly set: (to: Held | null) => M;
	readonly texts: readonly string[];
	readonly value: T | undefined;
}

// What a control of an app's own gets. One written for `Own<string | null>` takes a field that must hold text and one that may hold none. `Kind`
// is what the schema says the field holds and by which control, such as "PhotoId by photoPicker", so that one takes no other text.
export type Own<T, Kind = unknown, M = never> = Control<T, EditOf<Value<T>> | Value<T>, Kind, M>;
