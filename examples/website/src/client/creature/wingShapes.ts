import { ellipsePath, filledShape, outlinedShape, type Shape } from "#client/creature/shapes.ts";
import type { WINGS } from "#modules/chalk/shapes.ts";

const UPPER_WING_TILT = "rotate(-30 40 32)";
const LOWER_WING_TILT = "rotate(12 40 34)";

const WING_SHAPES: Record<(typeof WINGS)[number], readonly Shape[]> = {
	bat: [
		filledShape("M40 35C42 21 50 11 63 7 63.5 11 66 13 69 14 65.5 20 65.5 25 67.5 31 62 29.5 58 32 56.5 37 52 33.5 46 34 40 35Z", "#8a76bd"),
		outlinedShape("M41 34Q50 22 63 8M42 34.5Q54 25 66 29.5M42 34.7Q50 30 56 36", "#54437f", 1.5),
	],
	butterfly: [
		filledShape("M40 33C41 14 54 3 65 7 71 11 67 29 56 33 66 35 65 46 57 51 48 55 42 45 40 33Z", "#8b3f5e"),
		filledShape("M43 31C45 17 55 8 62.5 10.5 66 14 62 27 52 30.5Z", "#ff9d6b"),
		filledShape("M43.5 35.5C52 33.5 61 37 59.5 43 57 49 50 50 46.5 45Z", "#ffc36b"),
		filledShape(`${ellipsePath(60, 14.5, 2)}${ellipsePath(55, 45, 1.7)}`, "#fff3d6"),
	],
	dragonfly: [
		{ ...filledShape(ellipsePath(56, 31, 17, 4.8), "#9fe3ea", ".9"), transform: UPPER_WING_TILT },
		{ ...outlinedShape("M41 31H71M52 27.5v7M60 26.5v9", "#4b9aa8", 1), transform: UPPER_WING_TILT },
		{ ...filledShape(ellipsePath(54, 35, 14.5, 4.3), "#9fe3ea", ".7"), transform: LOWER_WING_TILT },
		{ ...outlinedShape("M41 35H67M52 32v6", "#4b9aa8", 1), transform: LOWER_WING_TILT },
	],
	feather: [
		filledShape("M39 35C40 22 48 9 66 6 68 12 65 16 63 17.5 66 20 63 25 60 25.5 62 29 58 33 55 32.5 56 37 49 41 39 35Z", "#fbfaf4"),
		outlinedShape("M44 31Q50 19 62 12M47 32.5Q53 24.5 59.5 21M49 34Q53 30 56.5 29", "#aebfc4", 1.5),
	],
	leaf: [
		filledShape("M39 34C39 18 51 8 66 8 67 24 57 36 39 34Z", "#79bd74"),
		filledShape("M39 35C50 34 60 40 61 51 50 53 41 47 39 35Z", "#5fa568"),
		outlinedShape("M40 33Q50 22 63 11M47 26l1-7M53 20.5l7 .5M41 36Q50 41 58.5 49", "#3c7750", 1.5),
	],
	round: [
		filledShape("M40 32C46 8 66 8 63 24 61 34 48 36 40 32Z", "#e9f3f2", ".75"),
		filledShape("M40 34C52 34 62 42 55 49 49 53 42 44 40 34Z", "#e9f3f2", ".55"),
	],
};

// The wings on the back of a creature, in the units of the viewBox in creature.ts.
export function wingShapes(wings: (typeof WINGS)[number]) {
	return WING_SHAPES[wings];
}
