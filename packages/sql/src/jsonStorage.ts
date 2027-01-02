import * as PgTypes from "@effect/sql-pg/PgTypes";
import { Predicate, Schema, SchemaGetter } from "effect";

function plain(value: unknown) {
	return PgTypes.isParameter(value) ? value.value : value;
}

// The parameter is only for the database. An answer to a client is JSON, so there the column is the value itself, as `read` makes it of what
// PostgreSQL hands out.
export function jsonStorage<TSchema extends Schema.Top>(
	schema: TSchema,
	parameter: (value: unknown) => PgTypes.Parameter,
	read: (stored: unknown) => unknown = (stored) => stored,
) {
	const value = SchemaGetter.transform((stored: unknown) => read(plain(stored)));
	const Column = Schema.declare(Predicate.isUnknown, {
		toCodecJson: () => Schema.link<unknown>()(Schema.Unknown, { decode: SchemaGetter.passthrough(), encode: value }),
	});
	return Column.pipe(Schema.decodeTo(Schema.Unknown, { decode: value, encode: SchemaGetter.transform(parameter) }), Schema.decodeTo(schema));
}
