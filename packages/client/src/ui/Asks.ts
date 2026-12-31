import { Schema } from "effect";
import { UiSchema } from "effect/ui";

export const Asks = UiSchema.TaggedEnum({
	PageLeft: { from: Schema.optional(Schema.String), href: Schema.String, instead: Schema.optional(Schema.Boolean) },
	QueryAsked: {},
	QueryChanged: { other: Schema.Boolean },
	QueryRead: {},
	QueryTook: {},
	// `fields` as `$.evolve` takes them. They hold functions, so what changes the state sees the state of its own moment.
	Stepped: { commands: Schema.Array(Schema.Any), fields: Schema.Any },
});
export type Asks = typeof Asks.Type;

// What `set`, `goTo` and `refresh` make, under one name: TypeScript would print all the cases of the enum into every error about a view.
export interface SetOrGoTo {
	readonly _tag: (typeof Asks.Type)["_tag"];
}
