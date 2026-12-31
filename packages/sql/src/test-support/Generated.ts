import { Schema } from "effect";
import { Model } from "effect/schema";

// A number that the database or the repository fills in, so an insert leaves it out.
export const Generated = Model.Field({ json: Schema.Number, select: Schema.Number, update: Schema.Number });

export const BY_ID = { direction: "asc", field: "id" } as const;
