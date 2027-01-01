import type { COLOURS } from "#modules/chalk/shapes.ts";

// The CSS colour of each chalk that a visitor can pick, as it is painted on the dark green chalkboard and on their creature.
export const CHALK_COLOURS: Record<(typeof COLOURS)[number], string> = {
	blue: "#9fcdf0",
	green: "#aee0ac",
	lilac: "#c6b0f2",
	mint: "#7fd8c8",
	orange: "#f0ad78",
	pink: "#f3a6b8",
	red: "#ee7f73",
	sea: "#6a9fe8",
	white: "#fffdf2",
	yellow: "#f2dc86",
};
