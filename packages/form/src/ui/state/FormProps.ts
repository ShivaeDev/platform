import { Schema, SchemaTransformation } from "effect";
import { type Drawn, nothingDrawn } from "#ui/state/Drawn.ts";
import { Fills } from "#ui/state/Fill.ts";

const Values = Schema.Record(Schema.String, Schema.Unknown);

// A page that the build has written says nothing of it, because the form draws again when the app starts.
const DrawnLast = Schema.Null.pipe(
	Schema.decodeTo(
		Schema.declare((value): value is Drawn => typeof value === "object"),
		SchemaTransformation.transform({ decode: nothingDrawn, encode: () => null }),
	),
);

export const FormProps = Schema.Struct({
	drawn: DrawnLast,
	fills: Fills,
	key: Schema.String,
	row: Values,
	turn: Schema.Number,
});
export type FormProps = typeof FormProps.Type;
