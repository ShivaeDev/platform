import { Schema } from "effect";

// A rule names every mistake in its options at once, and a misspelled option is one.
export function ruleOptions<TSchema extends Schema.ConstraintDecoder<unknown>>(schema: TSchema) {
	return Schema.toStandardSchemaV1(schema, { parseOptions: { errors: "all", onExcessProperty: "error" } });
}
