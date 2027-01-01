import { Schema } from "effect";
import { COLOURS, Face } from "#modules/chalk/shapes.ts";

// A stroke of a flower, in thousandths of the radius of the ring that it is drawn in. The page shows each one six times around the middle.
const InRing = Schema.Int.check(Schema.isBetween({ maximum: 1200, minimum: -1200 }));
export const MOST_PETALS = 24;
export const MOST_PETAL_POINTS = 160;
const Petal = Schema.Struct({
	colour: Schema.Literals(COLOURS),
	points: Schema.Array(Schema.Tuple([InRing, InRing])).check(Schema.isMinLength(2), Schema.isMaxLength(MOST_PETAL_POINTS)),
});
export const Petals = Schema.Array(Petal).check(Schema.isMinLength(1), Schema.isMaxLength(MOST_PETALS));
export const Flower = Schema.Struct({ by: Face, petals: Petals });
