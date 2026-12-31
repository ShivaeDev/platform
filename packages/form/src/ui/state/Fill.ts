import { Schema, SchemaTransformation } from "effect";
import type { Values } from "#ui/schema/Plan.ts";

// What fields shall hold, told by what they hold `now` and by what they held `before` somebody touched the form. As a function it is right also
// when another one came just before it.
export type Fill = (now: Values, before: Values) => Values;

export const Fill = Schema.declare((value): value is Fill => typeof value === "function");

// A page that the build has written says nothing of them, because nobody has filled anything there.
export const Fills = Schema.Null.pipe(
	Schema.decodeTo(Schema.Array(Fill), SchemaTransformation.transform<readonly Fill[], null>({ decode: () => [], encode: () => null })),
);
