import { Schema } from "effect";

export const ErrorsRow = Schema.Struct({
	firstAt: Schema.DateTimeUtcFromDate,
	id: Schema.String,
	lastAt: Schema.DateTimeUtcFromDate,
	place: Schema.NullOr(Schema.String),
	reason: Schema.String,
	requestId: Schema.NullOr(Schema.String),
	times: Schema.Int,
	what: Schema.String,
});
export type ErrorsRow = typeof ErrorsRow.Type;
