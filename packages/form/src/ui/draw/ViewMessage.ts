import { Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Filled } from "#ui/state/Fill.ts";

export const ViewMessage = UiSchema.TaggedEnum({
	Filled: { fill: Filled },
	Saved: { value: Schema.Unknown },
});
export type ViewMessage = typeof ViewMessage.Type;
