import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";
import type { FieldAttributes } from "@shivaedev/kit/fieldNotes.ts";
import type { Value } from "#ui/types/fieldKinds.ts";
import type { Shows } from "#ui/types/Shows.ts";

export type Bound = "a control";

export interface Given<out M = never> {
	readonly attributes: FieldAttributes;
	// Makes the message for the control's event. What `edit` returns stands in the field from then on. It gets what stands there `now` and what
	// stood there `before` somebody touched the form.
	readonly change: (edit: Edit) => M;
	readonly place: string;
	readonly texts: readonly string[];
}
export type Edit = (now: readonly string[], before: readonly string[]) => readonly string[];

// `Kind` is what the schema says it holds and by which control, such as "PhotoId by photoPicker", so that one takes no other text.
export interface Own<T, out Kind = unknown> {
	readonly "~kind"?: Kind;
	readonly given: <C extends View.Content<never, unknown>>(
		draw: (h: Html.H<never>, field: Given) => C,
	) => View.BuilderRef<never, View.Requirements<C>>;
	readonly input: (box: View.PartTarget<"input" | "textarea">) => View.BuilderRef<never, Shows<Bound>>;
	readonly many: [Value<T>] extends [readonly unknown[]] ? true : false;
	readonly pick: (
		option: View.ContainerBuilder<never, never, Html.Events, HTMLLabelElement, "label">,
		value: Value<T>,
		name: string,
	) => View.ContainerBuilder<never, Shows<Bound>, Record<never, never>, HTMLLabelElement, "label">;
	readonly value: T | undefined;
}
