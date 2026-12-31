import { Schema } from "effect";
import { UiSchema } from "effect/ui";

export const ViewMessage = UiSchema.TaggedEnum({
	Filled: { values: Schema.Record(Schema.String, Schema.Unknown) },
	Saved: { value: Schema.Unknown },
});
export type ViewMessage = typeof ViewMessage.Type;
