import { Schema, SchemaTransformation } from "effect";
import type { Values } from "#ui/schema/Plan.ts";
import { Pick } from "#ui/state/Pick.ts";

// What fields shall hold, told by what they hold `now` and by what they held `before` somebody touched the form. As a function it is right also
// when another one came just before it.
export type Fill = (now: Values, before: Values) => Values;

export const Fill = Schema.declare((value): value is Fill => typeof value === "function");

export const Choice = Schema.Struct({ field: Schema.String, whose: Schema.Literals(["mine", "theirs"]) });
export type Choice = typeof Choice.Type;

const Own = Schema.Struct({ path: Schema.String, to: Fill });
const Rows = Schema.Struct({ adds: Schema.Array(Schema.Unknown), path: Schema.String });

export const Filled = Schema.Union([Choice, Fill, Own, Pick, Rows]);
export type Filled = typeof Filled.Type;

export function isChoice(fill: Filled): fill is Choice {
	return "whose" in fill;
}

// A page that the build has written says nothing of them, because nobody has filled anything there.
export const Fills = Schema.Null.pipe(
	Schema.decodeTo(Schema.Array(Filled), SchemaTransformation.transform<readonly Filled[], null>({ decode: () => [], encode: () => null })),
);
