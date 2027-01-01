import { DARK_COLOUR, ellipsePath, filledShape, outlinedShape, roundedRectPath, type Shape } from "#client/creature/shapes.ts";
import type { HATS } from "#modules/chalk/shapes.ts";

const FLOWER_PLACEMENT = "translate(41 12) rotate(12)";
const BOW_TILT = "rotate(10 37 12)";
const PETAL_ANGLES = [0, 72, 144, 216, 288];

const HAT_SHAPES: Record<(typeof HATS)[number], readonly Shape[]> = {
	beanie: [
		filledShape("M22.5 16C22 5 28 2 33.5 2S46 5 45 16Z", "#d9574f"),
		outlinedShape("M28 3.5Q26 8 26.5 14M33.7 2V14M39.5 3.3Q41.5 8 41 14", "#a83c37", 1.5),
		filledShape(roundedRectPath(20.5, 12.5, 26.5, 6, 3), "#f4e9d8"),
		filledShape(ellipsePath(33.7, 0.5, 4), "#f4e9d8"),
	],
	bow: [
		filledShape("M37 12C32 3 24 3 24 7V17C24 21 32 20 37 12ZM37 12C42 3 50 3 50 7V17C50 21 42 20 37 12Z", "#e0588c"),
		outlinedShape("M36 11.5 28 9M36 13 28.5 15.5M38 11.5 46 9M38 13 45.5 15.5", "#a93566", 1.3),
		filledShape(roundedRectPath(33.8, 8.5, 6.5, 7.5, 2.5), "#b83b70"),
	].map((shape) => ({ ...shape, transform: BOW_TILT })),
	cook: [
		filledShape("M25 17V9.5Q18.5 8 20 2.5T28-1.5Q33-7 39-1.8 47-4 48 2T43 9.5V17Q34 14 25 17Z", "#fbfaf4"),
		filledShape("M25 17v-4Q34 10 43 13v4Q34 14 25 17Z", "#cfd8d8"),
		outlinedShape("M30.5 9.5V5.5M37.5 9.5V5.5", "#cfd8d8", 1.5),
	],
	crown: [
		filledShape("M23.5 17 22 4l6.5 5L33.5 1l5 8L45 4l-1.5 13Q33 13.5 23.5 17Z", "#ffcf4a"),
		filledShape("M23.3 15.2 23.5 17Q33 13.5 43.5 17l.2-1.9Q33 11.8 23.3 15.2Z", "#c98a1e"),
		filledShape(ellipsePath(33.5, 9.5, 1.9), "#e2574c"),
	],
	flower: [
		...PETAL_ANGLES.map((angle) => ({
			...outlinedShape(ellipsePath(0, -5.8, 4, 4.8), "#d5cbe6", 0.7, "#fff"),
			transform: `${FLOWER_PLACEMENT} rotate(${angle})`,
		})),
		{ ...filledShape(ellipsePath(0, 0, 3.5), "#f3b73c"), transform: FLOWER_PLACEMENT },
	],
	halo: [outlinedShape(ellipsePath(34, 5, 12.5, 3.9), "#ffe28a", 3), outlinedShape(ellipsePath(34, 4.5, 12.5, 3.9), "#fff8dc", 1)],
	headphones: [
		outlinedShape("M18.5 29C15 8 25 7.5 33 7.5S52 9 48.5 29", "#2c3a40", 4.2),
		outlinedShape("M18.5 29C15 8 25 7.5 33 7.5S52 9 48.5 29", "#7f979c", 1.3),
		filledShape(roundedRectPath(44, 23, 9, 14, 4.2), "#e2574c"),
		filledShape(roundedRectPath(13, 24, 7, 12, 3.4), "#e2574c"),
	],
	leaf: [filledShape("M34 16C30 4 42 0 50 3 48 12 42 16 34 16Z", "#7fc07c")],
	mushroom: [
		filledShape("M27 17.5Q28 12 28 10h12q0 4 1 7.5Q34 15 27 17.5Z", "#f1e4cc"),
		filledShape("M15.5 12C16 1 25-4 34-4s18 5 18.5 16Q34 7.5 15.5 12Z", "#d9493f"),
		filledShape(`${ellipsePath(26, 3.5, 3)}${ellipsePath(37, 0.5, 2.6)}${ellipsePath(44.5, 6, 2.5)}${ellipsePath(34.5, 6.5, 1.5)}`, "#fff"),
	],
	none: [],
	party: [filledShape("M25 17 34 0 42 16Z", "#e6a653"), filledShape(ellipsePath(34, 0, 3), "#fff")],
	propeller: [
		filledShape("M21.5 17C21.5 8 27 5.5 33.5 5.5S45.5 8 45.5 17Q33 13 21.5 17Z", "#4f86d9"),
		filledShape("M28.5 14.9C28.5 9 30.5 6 33.5 5.5 36.5 6 38.8 9 38.8 14.9Q33 14 28.5 14.9Z", "#ffcf4a"),
		outlinedShape("M33.5 6V1", DARK_COLOUR, 1.8),
		{ ...filledShape("M33.5 1.5C29-3 20-2 20 .8S29 5 33.5 1.5Z", "#e2574c"), className: "creature-propeller" },
		{ ...filledShape("M33.5 1.5C38-3 47-2 47 .8S38 5 33.5 1.5Z", "#7fc07c"), className: "creature-propeller" },
		filledShape(ellipsePath(33.5, 1.3, 1.7), "#fff"),
	],
	top: [outlinedShape("M24 16h20v-3h-4V2H28v11h-4z", "#6b7f83", 0.7, "#14191c"), filledShape("M28 9h12v3H28z", "#e88d7c")],
	witch: [
		filledShape("M17 17.5Q33 10.5 51 17 34 22 17 17.5Z", "#5b4a86"),
		filledShape("M24.5 16Q31 5 40-3.5q4.5 1 6 5l-4.5-.5Q41 9 43 15.7 33 18.5 24.5 16Z", "#715ca6"),
		filledShape("M25.3 14.5Q34 17 42.7 14.4L42 11.3Q34 13.7 27.3 11.5Z", "#ffcf4a"),
	],
};

// What a creature wears on its head, in the units of the viewBox in creature.ts.
export function hatShapes(hat: (typeof HATS)[number]) {
	return HAT_SHAPES[hat];
}
