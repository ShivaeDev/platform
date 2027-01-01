import { DARK_COLOUR, ellipsePath, filledShape, type Shape } from "#client/creature/shapes.ts";
import type { COATS } from "#modules/chalk/shapes.ts";

const SPOTS_PATH = [
	ellipsePath(43, 25, 3.6),
	ellipsePath(45, 37, 2.6),
	ellipsePath(38, 47, 3.4),
	ellipsePath(22.5, 47, 2.4),
	ellipsePath(30, 18.5, 2.4),
].join("");

// The pattern over the body of a creature, in the units of the viewBox in creature.ts. White would not show on a white body, so beige replaces it
// there.
export function coatShapes(coat: (typeof COATS)[number], hasWhiteBody: boolean): readonly Shape[] {
	const lightColour = hasWhiteBody ? "#d8c9ac" : "#fff";
	return {
		belly: [filledShape("M20 40C20 34 25 32 30 32S40 35 40 42 36 52 31 52 20 47 20 40Z", lightColour, ".5")],
		dipped: [filledShape("M16.2 38Q20 34.5 24.5 38T33 38T41 38T48.8 37.5C48 46 41.5 54 32 54S17.5 48 16.2 38Z", lightColour, ".45")],
		plain: [],
		spots: [filledShape(SPOTS_PATH, DARK_COLOUR, ".2")],
		stripes: [filledShape("M17.3 42Q32 48 47.2 42L45.3 46.5Q32 51.5 19.6 46.6ZM40 15.7Q41 20 47.8 24.6L49 30Q38 26 35.5 14.1Z", DARK_COLOUR, ".22")],
	}[coat];
}
