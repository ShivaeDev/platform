import { Schema } from "effect";

export function rowsOf<F extends Schema.Struct.Fields>(fields: F) {
	return Schema.Array(Schema.Struct(fields));
}
