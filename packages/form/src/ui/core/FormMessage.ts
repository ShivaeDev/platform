import { Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Draft } from "#ui/drafts/stored.ts";
import { Values } from "#ui/schema/Plan.ts";
import { Filled } from "#ui/state/Fill.ts";
import { Refusal } from "#ui/state/form.ts";

export const FormMessage = UiSchema.TaggedEnum({
	Added: { path: Schema.String },
	Changed: { also: Values, at: Schema.NullOr(Schema.Number), done: Schema.Boolean, path: Schema.String, value: Schema.Unknown },
	Checked: { half: Schema.NullOr(Refusal) },
	Filled: { fills: Schema.Array(Filled) },
	Finished: { path: Schema.String },
	// A press that the browser must not hear and that saves nothing.
	Ignored: {},
	Judged: { id: Schema.String, path: Schema.String },
	Left: { id: Schema.String, path: Schema.String },
	Pointed: {},
	PutBack: { path: Schema.String },
	ReceivedRow: { before: Values, points: Schema.Boolean },
	Refused: { field: Schema.NullOr(Schema.String), message: Schema.String },
	Removed: { key: Schema.String, path: Schema.String },
	Restored: Draft.fields,
	Saved: { value: Schema.Unknown },
	StartedOver: {},
	Submitted: {},
	TurnedEye: { path: Schema.String },
});
export type FormMessage = typeof FormMessage.Type;

export const FormEvents = UiSchema.TaggedEnum({ Saved: { value: Schema.Unknown } });
