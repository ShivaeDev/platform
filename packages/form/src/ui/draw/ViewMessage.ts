import { Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Fill } from "#ui/state/Fill.ts";

export const ViewMessage = UiSchema.TaggedEnum({
	Filled: { fill: Fill },
	Saved: { value: Schema.Unknown },
});
export type ViewMessage = typeof ViewMessage.Type;
