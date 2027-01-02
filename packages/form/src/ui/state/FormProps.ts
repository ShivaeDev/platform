import { Schema, SchemaTransformation } from "effect";
import { Values } from "#ui/schema/Plan.ts";
import { type Drawn, nothingDrawn } from "#ui/state/Drawn.ts";
import { Fills } from "#ui/state/Fill.ts";

// A page that the build has written says nothing of it, because the form draws again when the app starts.
const DrawnLast = Schema.Null.pipe(
	Schema.decodeTo(
		Schema.declare((value): value is Drawn => typeof value === "object"),
		SchemaTransformation.transform({ decode: nothingDrawn, encode: () => null }),
	),
);

export const FormProps = Schema.Struct({
	answer: Schema.Any,
	drawn: DrawnLast,
	fills: Fills,
	key: Schema.String,
	row: Values,
	turn: Schema.Number,
});
export type FormProps = typeof FormProps.Type;
