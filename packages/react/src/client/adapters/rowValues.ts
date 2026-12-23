import { Schema } from "effect";
import type { Fields } from "@shivaedev/form/shape.ts";

type Values = Readonly<Record<string, unknown>>;

// The hooks derive values only for fields that encode without services, which a struct's erased field type cannot show.
function serviceFree(fields: Schema.Struct<Fields>): Schema.Codec<Values, Values>;
function serviceFree(fields: unknown): unknown {
	return fields;
}

export function rowValues(fields: Schema.Struct<Fields>): (row: unknown) => Values {
	const encode = Schema.encodeUnknownSync(serviceFree(fields));
	// A loaded row already passed its schema; checking it again would turn stored data that today's checks reject into a crash instead of a field error.
	return (row) => encode(row, { disableChecks: true });
}
