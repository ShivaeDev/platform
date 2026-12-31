import { filled, round, type Shape, stroked } from "#client/creature/shapesOf.ts";
import type { FACES } from "#modules/chalk/shapes.ts";

const DARK = "#1b2225";
const TONGUE = "#e8576b";
const MOUTH = "#7a2433";

function line(d: string, width = 2) {
	return stroked(d, DARK, width);
}

function blinks(...shapes: readonly Shape[]): readonly Shape[] {
	return shapes.map((shape) => ({ ...shape, moves: "eyes" }));
}

function eye(x: number, far = 5): Shape {
	return stroked(round(x, 31, far), "#1b222547", 0.9, "#fff");
}

const SHUT = line("M20 32q5 4 10 0M32 32q5 4 10 0");
const CHEEKS = filled(`${round(20.5, 38.5, 3)}${round(41.5, 38.5, 3)}`, TONGUE, ".55");
const RIMS = `${round(24, 31.5, 6.3)}${round(38, 31.5, 6.3)}`;
const GLASSES = [stroked(RIMS, DARK, 2, "#dff3f660"), line("M30.2 30.5q1-1 1.7 0M44.3 30.5 48.5 29")];

interface Drawn {
	readonly asleep: readonly Shape[];
	readonly awake: readonly Shape[];
}

const DRAWN: Record<(typeof FACES)[number], Drawn> = {
	cyclops: {
		asleep: [line("M22.5 31q8.5 7 17 0", 2.4), line("M29 43h4")],
		awake: [
			...blinks(eye(31, 8.5), filled(round(29, 31.5, 4.4), "#3f8f86"), filled(round(28.6, 31.8, 2.5), DARK), filled(round(30.3, 29.8, 1.3), "#fff")),
			line("M26 43.5q5 3.5 10 0"),
			filled("M32.5 44.8h3l-1.3 2.7Z", "#fff"),
		],
	},
	glasses: {
		asleep: [SHUT, ...GLASSES, line("M29 43h4")],
		awake: [
			...blinks(filled(`${round(24, 32, 2.3)}${round(36, 32, 2.3)}`, DARK)),
			...GLASSES,
			stroked("M21 29l2.5-2.5M35 29l2.5-2.5", "#fff", 1.7),
			line("M28 42.5q3.5 2 6.5-1"),
		],
	},
	grumpy: {
		asleep: [SHUT, line("M20 26.5 28.5 29M42 26.5 33.5 29", 2.8), line("M27.5 43q3.5-3 7 0")],
		awake: [
			...blinks(eye(25), eye(37), filled(`${round(23.5, 32.5, 2.4)}${round(35.5, 32.5, 2.4)}`, DARK)),
			filled("M18.5 24.5 29.5 29.5 29.5 25 19 20.5ZM43.5 24.5 32.5 29.5 32.5 25 43 20.5Z", DARK),
			line("M26.5 43.5q4.5-4.5 9 0"),
		],
	},
	laugh: {
		asleep: [SHUT, stroked("M27 40.5q4 5 8 0Z", MOUTH, 1.5, MOUTH)],
		awake: [
			...blinks(line("M20.5 32.5q4-6 8.5 0M33 32.5q4.5-6 8.5 0", 2.4)),
			filled("M24 38.5Q31 40.5 38 38.5 37.5 47.5 31 47.5T24 38.5Z", MOUTH),
			filled("M27.3 46Q31 42.5 34.7 46 33 47.5 31 47.5T27.3 46Z", "#f08a93"),
			filled("M25 38.8Q31 40.5 37 38.8L36.7 41Q31 42 25.3 41Z", "#fff"),
		],
	},
	shy: {
		asleep: [SHUT, CHEEKS, line("M29.5 41.5q1.5 1.5 3 0")],
		awake: [
			...blinks(
				filled(`${round(24.5, 32.5, 3.1)}${round(36.5, 32.5, 3.1)}`, DARK),
				filled(`${round(23.4, 31.3, 1.1)}${round(35.4, 31.3, 1.1)}`, "#fff"),
			),
			CHEEKS,
			line("M27.5 39q1.7 2.6 3.4 0 1.7 2.6 3.4 0", 1.8),
		],
	},
	smile: {
		asleep: [SHUT, line("M29 42h4")],
		awake: [...blinks(eye(25), eye(37), filled(`${round(23.5, 32, 2.4)}${round(35.5, 32, 2.4)}`, DARK)), line("M27 41q4 4 8 0")],
	},
	wink: {
		asleep: [SHUT, line("M28 42q3 2 6 0")],
		awake: [
			...blinks(eye(25), filled(round(23.5, 32, 2.4), DARK)),
			line("M33 33.5 40.5 31 33.5 28.7", 2.4),
			line("M26 40q6 5 11-1"),
			filled("M29.5 42.3q.3 5 3.3 4.5t2-5.3Z", TONGUE),
		],
	},
};

export function faceOf(face: keyof typeof DRAWN, isAsleep: boolean) {
	return DRAWN[face][isAsleep ? "asleep" : "awake"];
}
