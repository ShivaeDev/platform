import { Schema } from "effect";
import { COLOURS, PublicCreature } from "#modules/chalk/shapes.ts";

export const MAX_PETALS = 24;
export const MAX_POINTS_PER_PETAL = 160;

const PetalCoordinate = Schema.Int.check(Schema.isBetween({ maximum: 1200, minimum: -1200 }));
const PetalPoint = Schema.Tuple([PetalCoordinate, PetalCoordinate]);
const Petal = Schema.Struct({
	colour: Schema.Literals(COLOURS),
	points: Schema.Array(PetalPoint).check(Schema.isMinLength(2), Schema.isMaxLength(MAX_POINTS_PER_PETAL)),
});
export const Petals = Schema.Array(Petal).check(Schema.isMinLength(1), Schema.isMaxLength(MAX_PETALS));

// A flower that a visitor drew, with the creature that stands for them. Each petal is one line from the visitor's hand, and the page repeats it six
// times around the middle. Its points are x and y from the middle, in thousandths of the radius of the ring that the page shows to draw in, and a
// petal may reach a little over that ring.
export const Flower = Schema.Struct({ creature: PublicCreature, petals: Petals });
