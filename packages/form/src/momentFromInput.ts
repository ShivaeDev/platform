import { Schema, SchemaTransformation } from "effect";

const MINUTE = 60_000;

// A `datetime-local` input shows the time where the person is and names no time zone. UTC text in it would move the moment at every save.
function onTheirClock(moment: Date) {
	return new Date(moment.getTime() - moment.getTimezoneOffset() * MINUTE).toISOString().slice(0, 16);
}

export const MomentFromInput = Schema.NonEmptyString.pipe(
	Schema.decodeTo(Schema.Date, SchemaTransformation.transform({ decode: (text) => new Date(text), encode: onTheirClock })),
);

export const OptionalMomentFromInput = Schema.String.pipe(
	Schema.decodeTo(
		Schema.NullOr(Schema.Date),
		SchemaTransformation.transform({
			decode: (text) => (text === "" ? null : new Date(text)),
			encode: (moment) => (moment === null ? "" : onTheirClock(moment)),
		}),
	),
);
