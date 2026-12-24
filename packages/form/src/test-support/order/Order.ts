import { Context, type Effect, Equal, Schema, SchemaGetter, type SchemaIssue } from "effect";
import * as Effects from "effect/Effect";
import { NumberFromInput } from "#numberFromInput.ts";

export class Names extends Context.Service<Names, { readonly read: (typed: string) => Effect.Effect<string, SchemaIssue.Issue> }>()(
	"@shivaedev/form/test-support/order/Names",
) {}

const Name = Schema.String.pipe(
	Schema.decodeTo(Schema.NonEmptyString, {
		decode: SchemaGetter.transformEffect((typed) => Effects.flatMap(Names, (names) => names.read(typed))),
		encode: SchemaGetter.passthrough(),
	}),
);

export const Order = Schema.Struct({
	again: Schema.Redacted(Schema.String),
	boxes: Schema.Struct({ least: NumberFromInput, most: NumberFromInput }),
	// Somebody forgot Redacted here.
	currentPassword: Schema.optionalKey(Schema.String),
	name: Name,
	note: Schema.optionalKey(Schema.String),
	parts: Schema.Array(
		Schema.Struct({
			id: Schema.optionalKey(Schema.Union([Schema.Number, Schema.String])),
			text: Schema.String.check(Schema.isNonEmpty({ message: "Say which part" })),
		}),
	),
	password: Schema.Redacted(
		Schema.String.check(Schema.makeFilter((text) => text === "" || text.length >= 8 || `"${text}" is shorter than eight characters`)),
	),
	photo: Schema.NullOr(Schema.File),
}).check(Schema.makeFilter((order) => Equal.equals(order.password, order.again), { message: "The two passwords differ" }));

export type TypedOrder = typeof Order.Encoded;
