import { Schema } from "effect";
import { command } from "@shivaedev/contract/operation.ts";
import { putUp } from "#modules/chalk/server/putUp.ts";
import { Spot, Strokes } from "#modules/chalk/shapes.ts";

export const Draw = command("draw", {
	payload: Schema.Struct({ ...Spot.fields, strokes: Strokes }),
	*run({ strokes, ...spot }) {
		return yield* putUp(spot, { strokes, text: null });
	},
});
