import { Effect, Schema } from "effect";
import type { SqlNameTransforms } from "#clientOptions.ts";
import { storageSchema } from "#storageSchema.ts";

// A model variant fills fields such as Model.DateTimeInsertFromDate through its constructor defaults, which encoding never runs;
// checks stay with the encode that follows, so a write still fails with the same SchemaError as before.
export function generatedValues(variant: Schema.Constraint) {
	const schema = Schema.make<Schema.Top>(variant.ast);
	return (input: unknown) => Effect.mapError(schema.makeEffect(input, { disableChecks: true }), (issue) => new Schema.SchemaError(issue));
}

export function encodeGenerated(variant: Schema.Constraint, fields: Schema.Struct.Fields, names: SqlNameTransforms | undefined) {
	const fill = generatedValues(variant);
	const encode = Schema.encodeEffect(storageSchema(variant, fields, names));
	return (input: unknown) => Effect.flatMap(fill(input), encode);
}
