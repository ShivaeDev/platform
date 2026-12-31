import { Schema } from "effect";
import type { View } from "effect/ui";
import { Html } from "effect/ui/html";

const Around = Html.component({ message: Schema.Never, model: Schema.Null, name: "Spot", restore: false }).make({
	init: () => null,
	parts: () => ({}),
	update: ($) => $.model,
});

// The place of one drawing. An agent may draw two tables of the same name, and Effect tells what stands in one view apart by name, so each has a
// view of its own. One that throws is logged and leaves the rest of the conversation standing.
export function Spot<M, R>(h: Html.H<M>, key: string, view: () => View.Content<M, R>, instead?: () => View.Content<M>): View.Content<M, R> {
	return Around(h, { fallback: instead ?? (() => h.p("This could not be shown.")), key, view });
}
