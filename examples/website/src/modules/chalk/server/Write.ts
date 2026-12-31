import { Schema } from "effect";
import { command } from "@shivaedev/contract/operation.ts";
import { putUp } from "#modules/chalk/server/putUp.ts";
import { Spot, Words } from "#modules/chalk/shapes.ts";

export const Write = command("write", {
	payload: Schema.Struct({ ...Spot.fields, text: Words }),
	*run({ text, ...spot }) {
		return yield* putUp(spot, { strokes: null, text });
	},
});
