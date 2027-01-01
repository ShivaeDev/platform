import { DARK_COLOUR, ellipsePath, filledShape, outlinedShape, roundedRectPath, type Shape } from "#client/creature/shapes.ts";
import type { Tool } from "#client/tools/toolbox.ts";

const CHALK_COLOUR = "var(--chalk-colour, #fffdf2)";
const WIPER_TILT = "rotate(-14 8 54)";
const SPRAY_DROPS_PATH = [
	ellipsePath(-1, 38, 1.5),
	ellipsePath(-5, 35, 1.5),
	ellipsePath(-5, 40, 1.5),
	ellipsePath(-9.5, 37.5, 1.5),
	ellipsePath(-9, 43, 1.5),
].join("");

const TOOL_SHAPES: Record<Tool, readonly Shape[]> = {
	chalk: [outlinedShape("M12 49 1 59", CHALK_COLOUR, 6)],
	drop: [
		filledShape("M4 44C9 51 11.5 53 11.5 57a7.5 7.5 0 0 1-15 0C-3.5 53-1 51 4 44Z", "#9fd4e8"),
		outlinedShape("M0 57q.4 3.6 3.5 4", "#fff", 1.9),
	],
	pencil: [
		outlinedShape("M16 43 5.5 54.5", "#e6a653", 5),
		outlinedShape("M18 41l-2.5 2.5", "#e88d7c", 5),
		filledShape("M5.5 58.2-.5 60.5 1.6 54.7Z", "#f3e3c6"),
		outlinedShape("M1.5 59.7-.5 60.5.2 58.4Z", CHALK_COLOUR, 1, CHALK_COLOUR),
	],
	side: [{ ...filledShape(roundedRectPath(-7, 49, 23, 8.5, 3.5), CHALK_COLOUR), transform: "rotate(-14 5 53)" }],
	smudge: [outlinedShape("M12 50 3 57", "#b98a5a", 3.5), filledShape("M6 53.5-2.5 57.5Q-6 61-7.5 64.5-2 65 1.5 62.5L7.5 56Z", "#9fcdf0")],
	spray: [
		filledShape(roundedRectPath(1, 45, 12, 17, 3), CHALK_COLOUR),
		filledShape("M1 51h12v4H1z", DARK_COLOUR, ".35"),
		filledShape("M2.5 45q0-4 4.5-4t4.5 4z", "#8ea5a5"),
		filledShape(roundedRectPath(4.5, 37.5, 5, 4, 1), "#e4e1d6"),
		filledShape(SPRAY_DROPS_PATH, CHALK_COLOUR),
	],
	stars: [outlinedShape("M15 45 3 53", "#f4e9d8", 2.6), filledShape("M-1 47q1 7 8 8-7 1-8 8-1-7-8-8 7-1 8-8Z", CHALK_COLOUR)],
	wiper: [
		{ ...filledShape(roundedRectPath(-10, 47, 28, 8, 2), "#a27e54"), transform: WIPER_TILT },
		{ ...filledShape(roundedRectPath(-10, 55, 28, 6, 2), "#e4e1d6"), transform: WIPER_TILT },
	],
};

// The tool in the hand of a creature, in the units of the viewBox in creature.ts.
export function toolShapes(tool: Tool) {
	return TOOL_SHAPES[tool];
}

// Where the tool touches the chalkboard, as x and y from the top left corner of the creature's picture of 80 by 72 units.
export const TOOL_TIPS: Record<Tool, readonly [number, number]> = {
	chalk: [13, 65],
	drop: [16, 63],
	pencil: [11.5, 66.5],
	side: [17, 59],
	smudge: [5, 70],
	spray: [4, 45],
	stars: [11, 61],
	wiper: [16, 61],
};
