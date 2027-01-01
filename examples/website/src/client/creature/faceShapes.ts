import { DARK_COLOUR, ellipsePath, filledShape, outlinedShape, type Shape } from "#client/creature/shapes.ts";
import type { FACES } from "#modules/chalk/shapes.ts";

const EYE_OUTLINE_COLOUR = `${DARK_COLOUR}47`;
const TONGUE_COLOUR = "#e8576b";
const MOUTH_COLOUR = "#7a2433";

function darkLine(d: string, strokeWidth = 2) {
	return outlinedShape(d, DARK_COLOUR, strokeWidth);
}

function circlePairPath(leftX: number, rightX: number, y: number, radius: number) {
	return `${ellipsePath(leftX, y, radius)}${ellipsePath(rightX, y, radius)}`;
}

function blinkingEyes(...shapes: readonly Shape[]): readonly Shape[] {
	return shapes.map((shape) => ({ ...shape, className: "creature-eyes" }));
}

function eyeball(x: number, radius = 5) {
	return outlinedShape(ellipsePath(x, 31, radius), EYE_OUTLINE_COLOUR, 0.9, "#fff");
}

const CLOSED_EYES = darkLine("M20 32q5 4 10 0M32 32q5 4 10 0");
const CHEEKS = filledShape(circlePairPath(20.5, 41.5, 38.5, 3), TONGUE_COLOUR, ".55");
const GLASSES = [outlinedShape(circlePairPath(24, 38, 31.5, 6.3), DARK_COLOUR, 2, "#dff3f660"), darkLine("M30.2 30.5q1-1 1.7 0M44.3 30.5 48.5 29")];

interface FaceStates {
	readonly asleep: readonly Shape[];
	readonly awake: readonly Shape[];
}

const FACE_SHAPES: Record<(typeof FACES)[number], FaceStates> = {
	cyclops: {
		asleep: [darkLine("M22.5 31q8.5 7 17 0", 2.4), darkLine("M29 43h4")],
		awake: [
			...blinkingEyes(
				eyeball(31, 8.5),
				filledShape(ellipsePath(29, 31.5, 4.4), "#3f8f86"),
				filledShape(ellipsePath(28.6, 31.8, 2.5), DARK_COLOUR),
				filledShape(ellipsePath(30.3, 29.8, 1.3), "#fff"),
			),
			darkLine("M26 43.5q5 3.5 10 0"),
			filledShape("M32.5 44.8h3l-1.3 2.7Z", "#fff"),
		],
	},
	glasses: {
		asleep: [CLOSED_EYES, ...GLASSES, darkLine("M29 43h4")],
		awake: [
			...blinkingEyes(filledShape(circlePairPath(24, 36, 32, 2.3), DARK_COLOUR)),
			...GLASSES,
			outlinedShape("M21 29l2.5-2.5M35 29l2.5-2.5", "#fff", 1.7),
			darkLine("M28 42.5q3.5 2 6.5-1"),
		],
	},
	grumpy: {
		asleep: [CLOSED_EYES, darkLine("M20 26.5 28.5 29M42 26.5 33.5 29", 2.8), darkLine("M27.5 43q3.5-3 7 0")],
		awake: [
			...blinkingEyes(eyeball(25), eyeball(37), filledShape(circlePairPath(23.5, 35.5, 32.5, 2.4), DARK_COLOUR)),
			filledShape("M18.5 24.5 29.5 29.5 29.5 25 19 20.5ZM43.5 24.5 32.5 29.5 32.5 25 43 20.5Z", DARK_COLOUR),
			darkLine("M26.5 43.5q4.5-4.5 9 0"),
		],
	},
	laugh: {
		asleep: [CLOSED_EYES, outlinedShape("M27 40.5q4 5 8 0Z", MOUTH_COLOUR, 1.5, MOUTH_COLOUR)],
		awake: [
			...blinkingEyes(darkLine("M20.5 32.5q4-6 8.5 0M33 32.5q4.5-6 8.5 0", 2.4)),
			filledShape("M24 38.5Q31 40.5 38 38.5 37.5 47.5 31 47.5T24 38.5Z", MOUTH_COLOUR),
			filledShape("M27.3 46Q31 42.5 34.7 46 33 47.5 31 47.5T27.3 46Z", "#f08a93"),
			filledShape("M25 38.8Q31 40.5 37 38.8L36.7 41Q31 42 25.3 41Z", "#fff"),
		],
	},
	shy: {
		asleep: [CLOSED_EYES, CHEEKS, darkLine("M29.5 41.5q1.5 1.5 3 0")],
		awake: [
			...blinkingEyes(filledShape(circlePairPath(24.5, 36.5, 32.5, 3.1), DARK_COLOUR), filledShape(circlePairPath(23.4, 35.4, 31.3, 1.1), "#fff")),
			CHEEKS,
			darkLine("M27.5 39q1.7 2.6 3.4 0 1.7 2.6 3.4 0", 1.8),
		],
	},
	smile: {
		asleep: [CLOSED_EYES, darkLine("M29 42h4")],
		awake: [...blinkingEyes(eyeball(25), eyeball(37), filledShape(circlePairPath(23.5, 35.5, 32, 2.4), DARK_COLOUR)), darkLine("M27 41q4 4 8 0")],
	},
	wink: {
		asleep: [CLOSED_EYES, darkLine("M28 42q3 2 6 0")],
		awake: [
			...blinkingEyes(eyeball(25), filledShape(ellipsePath(23.5, 32, 2.4), DARK_COLOUR)),
			darkLine("M33 33.5 40.5 31 33.5 28.7", 2.4),
			darkLine("M26 40q6 5 11-1"),
			filledShape("M29.5 42.3q.3 5 3.3 4.5t2-5.3Z", TONGUE_COLOUR),
		],
	},
};

// The face of a creature, in the units of the viewBox in creature.ts.
export function faceShapes(face: (typeof FACES)[number], isAsleep: boolean) {
	return FACE_SHAPES[face][isAsleep ? "asleep" : "awake"];
}
