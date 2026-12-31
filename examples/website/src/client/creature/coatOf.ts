import { filled, round, type Shape } from "#client/creature/shapesOf.ts";
import type { COATS } from "#modules/chalk/shapes.ts";

const DARK = "#1b2225";
const SPOTS = [
	[43, 25, 3.6],
	[45, 37, 2.6],
	[38, 47, 3.4],
	[22.5, 47, 2.4],
	[30, 18.5, 2.4],
] as const;

// What lies over the colour of the body. On a white one the light parts are sand.
export function coatOf(coat: (typeof COATS)[number], isWhite: boolean): readonly Shape[] {
	const light = isWhite ? "#d8c9ac" : "#fff";
	return {
		belly: [filled("M20 40C20 34 25 32 30 32S40 35 40 42 36 52 31 52 20 47 20 40Z", light, ".5")],
		dipped: [filled("M16.2 38Q20 34.5 24.5 38T33 38T41 38T48.8 37.5C48 46 41.5 54 32 54S17.5 48 16.2 38Z", light, ".45")],
		plain: [],
		spots: [filled(SPOTS.map(([x, y, far]) => round(x, y, far)).join(""), DARK, ".2")],
		stripes: [filled("M17.3 42Q32 48 47.2 42L45.3 46.5Q32 51.5 19.6 46.6ZM40 15.7Q41 20 47.8 24.6L49 30Q38 26 35.5 14.1Z", DARK, ".22")],
	}[coat];
}
