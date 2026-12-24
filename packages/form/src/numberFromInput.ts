import { Schema, SchemaTransformation } from "effect";

// Number("") is 0, so a blank input would pass for a zero without the non-empty step.
export const NumberFromInput = Schema.Trim.pipe(Schema.decodeTo(Schema.NonEmptyString.pipe(Schema.decodeTo(Schema.FiniteFromString))));

export const OptionalNumberFromInput = Schema.Trim.pipe(
	Schema.decodeTo(
		Schema.NullOr(Schema.Finite),
		SchemaTransformation.transform({
			decode: (text) => (text === "" ? null : Number(text)),
			encode: (value) => (value === null ? "" : String(value)),
		}),
	),
);
