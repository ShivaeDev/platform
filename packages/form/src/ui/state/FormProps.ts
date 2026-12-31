import { Schema } from "effect";
import type { Drawn } from "#ui/state/Drawn.ts";

const Values = Schema.Record(Schema.String, Schema.Unknown);

export const FormProps = Schema.Struct({
	drawn: Schema.declare((value): value is Drawn => typeof value === "object"),
	fills: Schema.Array(Values),
	key: Schema.String,
	row: Values,
	turn: Schema.Number,
});
export type FormProps = typeof FormProps.Type;
