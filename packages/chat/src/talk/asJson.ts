import { Schema } from "effect";
import { trusted } from "@shivaedev/kit/adapters/trusted.ts";

// How a value of a tool travels. A tool in a list of any tools does not say what its schema holds or needs.
export function asJson(schema: Schema.Top): Schema.Codec<unknown> {
	return trusted<Schema.Codec<unknown>>(Schema.toCodecJson(schema));
}
