import { Schema } from "effect";
import { Values } from "#ui/schema/Plan.ts";

const Stored = Schema.fromJsonString(Values);

// As the device would give it back.
export function throughJson(values: Values): Values {
	return Schema.decodeSync(Stored)(Schema.encodeSync(Stored)(values));
}
