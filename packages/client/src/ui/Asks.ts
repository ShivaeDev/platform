import { Schema } from "effect";
import { UiSchema } from "effect/ui";

// What the view of a query or a page asks for, beside its own events.
export const Asks = UiSchema.TaggedEnum({
	PageLeft: { from: Schema.String, href: Schema.String, instead: Schema.optional(Schema.Boolean) },
	QueryAsked: {},
	QueryChanged: {},
	QueryTook: {},
});
export type Asks = typeof Asks.Type;
