import { type Schema, Struct } from "effect";
import type { Fields } from "@shivaedev/form/shape.ts";

// The hooks require `fields` for a command whose payload is not a struct, which the erased payload cannot show.
function structPayload(payload: unknown): Schema.Struct<Fields>;
function structPayload(payload: unknown): unknown {
	return payload;
}

export function formFields(payload: unknown, fields: Schema.Struct<Fields> | undefined, fixed: object | undefined): Schema.Struct<Fields> {
	const fixedKeys = Object.keys(fixed ?? {});
	if (fields !== undefined || fixedKeys.length === 0) {
		return fields ?? structPayload(payload);
	}
	return structPayload(payload).mapFields(Struct.omit(fixedKeys));
}
