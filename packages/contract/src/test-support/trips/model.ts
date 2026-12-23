import { Schema, SchemaGetter } from "effect";
import { BadRequest, Conflict, NotFound, Unauthorized } from "@shivaedev/errors/taxonomy.ts";
import { fieldRejection } from "#rejection.ts";

const startsBeforeItEnds = Schema.makeFilter(({ first, last }: { readonly first: number; readonly last: number }) => first < last, {
	message: "A trip starts before it ends",
});
const Days = { first: Schema.NumberFromString, last: Schema.NumberFromString };

export const TripFields = Schema.Struct({ ...Days, title: Schema.String }).check(startsBeforeItEnds);
// Checked as it is sent instead of as it is written down.
export const AgainFields = Schema.Struct({ ...Days, ticket: Schema.BigInt })
	.check(startsBeforeItEnds)
	.pipe(
		Schema.decodeTo(Schema.Struct({ first: Schema.Number, last: Schema.Number, ticket: Schema.BigInt }), {
			decode: SchemaGetter.passthrough(),
			encode: SchemaGetter.passthrough(),
		}),
	);

export class TitleTaken extends Schema.TaggedError<TitleTaken>()("TitleTaken", fieldRejection(TripFields)) {}

export const PlannedTrip = Schema.Struct({
	id: Schema.Number,
	planned: Schema.Date,
	ticket: Schema.BigInt,
	title: Schema.String,
	version: Schema.Number,
});

export const tripWire = {
	again: { rejections: { BadRequest, NotFound, TitleTaken, Unauthorized }, success: PlannedTrip },
	cancel: { rejections: { NotFound }, success: Schema.Void },
	mine: { rejections: { Unauthorized }, success: Schema.mutable(Schema.Array(PlannedTrip)) },
	one: { rejections: { NotFound }, success: PlannedTrip },
	plan: { rejections: { BadRequest, TitleTaken, Unauthorized }, success: PlannedTrip },
	rename: { rejections: { Conflict }, success: Schema.Number },
} as const;
