import { Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Values } from "#ui/schema/Plan.ts";
import { Opened, Said } from "#ui/sheet/Opened.ts";

// `moves` brings a person to what the file now says, because the control that was pressed is often gone.
export const FieldMessage = UiSchema.TaggedEnum({
	Asked: {},
	Chosen: { files: Schema.Array(Schema.instanceOf(File)) },
	Dropped: {},
	Failed: { words: Schema.String },
	Pressed: {},
	Read: { moves: Schema.Boolean, opened: Opened },
	Said: { said: Said },
	Sent: { saved: Schema.Boolean },
});
export type FieldMessage = typeof FieldMessage.Type;

// What the form holds from now on: the rows, or why there are none that could be sent.
export const FieldEvents = UiSchema.TaggedEnum({ Holds: { value: Schema.Union([Schema.Array(Values), Schema.String, Schema.Undefined]) } });
