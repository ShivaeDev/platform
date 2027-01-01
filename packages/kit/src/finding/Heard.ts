import { Schema } from "effect";
import { UiSchema } from "effect/ui";

// What somebody does in the field and its list. `Left` is the field without the focus, `Tapped` a pick by finger, and `Released` a key let go.
export const Heard = UiSchema.TaggedEnum({
	Asked: { open: Schema.Boolean },
	Cleared: {},
	Escaped: {},
	Ignored: {},
	Left: {},
	Picked: { said: Schema.String, values: Schema.Array(Schema.String) },
	Released: {},
	Tapped: {},
	Typed: { text: Schema.String },
});
export type Heard = typeof Heard.Type;
