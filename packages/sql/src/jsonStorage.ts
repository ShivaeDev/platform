import * as PgTypes from "@effect/sql-pg/PgTypes";
import { Predicate, Schema, SchemaGetter } from "effect";

function plain(value: unknown) {
	return PgTypes.isParameter(value) ? value.value : value;
}

// The parameter is only for the database. An answer to a client is JSON, so there the column is the value itself.
const Column = Schema.declare(Predicate.isUnknown, {
	toCodecJson: () => Schema.link<unknown>()(Schema.Unknown, { decode: SchemaGetter.passthrough(), encode: SchemaGetter.transform(plain) }),
});

export function jsonStorage<TSchema extends Schema.Top>(schema: TSchema, parameter: (value: unknown) => PgTypes.Parameter) {
	return Column.pipe(
		Schema.decodeTo(Schema.Unknown, { decode: SchemaGetter.transform(plain), encode: SchemaGetter.transform(parameter) }),
		Schema.decodeTo(schema),
	);
}
