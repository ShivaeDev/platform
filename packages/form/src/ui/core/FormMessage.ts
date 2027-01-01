import { Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Draft } from "#ui/drafts/stored.ts";
import { Fill } from "#ui/state/Fill.ts";
import { Refusal } from "#ui/state/form.ts";

const Values = Schema.Record(Schema.String, Schema.Unknown);

export const FormMessage = UiSchema.TaggedEnum({
	Changed: { also: Values, at: Schema.NullOr(Schema.Number), done: Schema.Boolean, path: Schema.String, value: Schema.Unknown },
	Checked: { half: Schema.NullOr(Refusal) },
	Chose: { field: Schema.String, whose: Schema.Literals(["mine", "theirs"]) },
	Filled: { fills: Schema.Array(Fill) },
	Finished: {},
	Judged: { id: Schema.String, path: Schema.String },
	Left: { id: Schema.String, path: Schema.String },
	ReceivedRow: { before: Values },
	Refused: { field: Schema.NullOr(Schema.String), message: Schema.String },
	Restored: Draft.fields,
	Saved: { value: Schema.Unknown },
	StartedOver: {},
	Submitted: {},
});
export type FormMessage = typeof FormMessage.Type;

export const FormEvents = UiSchema.TaggedEnum({ Saved: { value: Schema.Unknown } });
