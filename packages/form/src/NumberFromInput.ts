import { Schema } from "effect";

// Number("") is 0, so a blank input would pass for a zero without the non-empty step.
export const NumberFromInput = Schema.Trim.pipe(Schema.decodeTo(Schema.NonEmptyString.pipe(Schema.decodeTo(Schema.FiniteFromString))));
