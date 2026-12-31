import { Schema } from "effect";
import { UiSchema } from "effect/ui";

export const ComposerMessage = UiSchema.TaggedEnum({
	Failed: { id: Schema.String, words: Schema.String },
	Filled: { fills: Schema.Int, goes: Schema.Boolean },
	Left: {},
	Looked: {},
	Sent: { id: Schema.String, value: Schema.Unknown },
	Stopped: {},
	Submitted: {},
	Suggested: { text: Schema.String },
	Typed: { text: Schema.String },
});
export type ComposerMessage = typeof ComposerMessage.Type;
