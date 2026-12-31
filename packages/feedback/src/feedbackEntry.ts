import { Schema } from "effect";

export const LONGEST_TEXT = 2000;
const LONGEST_PATTERN = 500;
const MOST_STEPS = 10;

const PagePattern = Schema.String.check(Schema.isMaxLength(LONGEST_PATTERN));

export const FeedbackText = Schema.Struct({
	text: Schema.String.check(Schema.isMaxLength(LONGEST_TEXT), Schema.isPattern(/\S/u, { message: "Write a few words" })),
});

// What goes along names pages by their pattern and commands by their name, so nothing the person typed or opened is in it.
export const Sent = {
	...FeedbackText.fields,
	// The request id that the error log has for the crash the person writes about.
	crash: Schema.optionalKey(Schema.String.check(Schema.isMaxLength(128))),
	path: PagePattern,
	steps: Schema.Array(PagePattern).check(Schema.isMaxLength(MOST_STEPS)),
};

export const FeedbackEntry = Schema.Struct({
	appVersion: Schema.NullOr(Schema.String),
	errorId: Schema.NullOr(Schema.String),
	fromEmail: Schema.String,
	fromName: Schema.String,
	id: Schema.String,
	path: Schema.String,
	sentAt: Schema.DateTimeUtcFromDate,
	steps: Schema.Array(Schema.String),
	text: Schema.String,
});
export type FeedbackEntry = typeof FeedbackEntry.Type;
