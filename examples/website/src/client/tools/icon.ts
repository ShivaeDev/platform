import type { Html } from "effect/ui/html";
import { CHALK_COLOURS } from "#client/chalkColours.ts";
import { ellipsePath, filledShape, outlinedShape, renderShapes, roundedRectPath, type Shape } from "#client/creature/shapes.ts";
import type { Tool } from "#client/tools/toolbox.ts";

const CHOSEN_COLOUR = "var(--chalk-colour)";

// Small pictures of the tools for buttons. "side" is a stick of chalk laid flat, "smudge" a wet finger, "drop" water and "stars" leaves
// little stars and specks of chalk dust.
const TOOL_ICONS: Record<Tool, readonly Shape[]> = {
	chalk: [outlinedShape("M6 22 20 8", CHOSEN_COLOUR, 7), outlinedShape("M2 26q3-2 5-1", CHOSEN_COLOUR, 1.6)],
	drop: [filledShape("M14 2C19 9 23 13 23 18a9 9 0 0 1-18 0C5 13 9 9 14 2Z", "#9fd4e8"), outlinedShape("M9.5 18q.5 4.5 4.5 5", "#fff", 2.2)],
	pencil: [
		outlinedShape("M9 19 21 7", "#e6a653", 6),
		outlinedShape("m22 6 1.4-1.4", "#e88d7c", 6),
		filledShape("M3 25 5.9 17.9 10.1 22.1Z", "#f3e3c6"),
		filledShape("m3 25 1.2-3 1.8 1.8Z", CHOSEN_COLOUR),
	],
	side: [
		filledShape(roundedRectPath(3, 3, 22, 9, 3.5), CHOSEN_COLOUR),
		outlinedShape("M5 16h5m2.5 0h1m3 0h5M4 20h3m3 0h6m3 0h2M7 24h5m3 0h1m3 0h3", CHOSEN_COLOUR, 2.2),
	],
	smudge: [
		filledShape("M9 26c-3-4-4-8-3-10l3 2V6a2.5 2.5 0 0 1 5 0v7l7 1.5c2 .5 3 2 2.5 4L22 26Z", "#f0c9a4"),
		outlinedShape("M3 4q3-3 6-1M17 4q4-3 8 0", "#9fcdf0", 2.2),
	],
	spray: [
		filledShape(roundedRectPath(11, 11, 13, 16, 3), CHOSEN_COLOUR),
		filledShape("M11 17h13v4H11z", "#1b2225", ".35"),
		filledShape("M12.5 11q0-4 5-4t5 4z", "#8ea5a5"),
		filledShape(roundedRectPath(15, 3, 5, 4, 1), "#e4e1d6"),
		filledShape(
			`${ellipsePath(10, 5, 1.4)}${ellipsePath(6, 2.5, 1.2)}${ellipsePath(6, 7, 1.5)}${ellipsePath(2, 5, 1.2)}${ellipsePath(2.5, 10, 1.3)}`,
			CHOSEN_COLOUR,
		),
	],
	stars: [
		filledShape("M16 3c1 7 3 9 10 10-7 1-9 3-10 10-1-7-3-9-10-10 7-1 9-3 10-10Z", CHOSEN_COLOUR),
		filledShape(`M5 18c.5 3 1.5 4 4.5 4.5C6.5 23 5.5 24 5 27c-.5-3-1.5-4-4.5-4.5C3.5 22 4.5 21 5 18Z${ellipsePath(6, 5, 1.6)}`, CHOSEN_COLOUR, ".75"),
	],
	wiper: [filledShape(roundedRectPath(2, 7, 24, 8, 2.5), "#a27e54"), filledShape(roundedRectPath(2, 14, 24, 7, 2), "#e4e1d6")],
};

export function toolIcon<M>(h: Html.H<M>, tool: Tool) {
	return h.svg.attrs({ "aria-hidden": "true", viewBox: "0 0 28 28" }).children(renderShapes(h, TOOL_ICONS[tool]));
}

// A painter's palette with four dots of paint, for the button that opens the tools and colours.
export function paletteIcon<M>(h: Html.H<M>) {
	return h.svg
		.attrs({ "aria-hidden": "true", viewBox: "0 0 28 28" })
		.children(
			renderShapes(h, [
				filledShape(
					"M14 2C7 2 2 7.500 2 14s5 12 11.500 12c2 0 3-1.200 2.500-3-.6-2 .5-3.500 2.500-3.500h3c3 0 4.500-2.500 4.500-5.500C26 7 20.500 2 14 2Z",
					"#e4e1d6",
				),
				filledShape(ellipsePath(6.5, 14, 2), CHALK_COLOURS.sea),
				filledShape(ellipsePath(8.5, 8.5, 2), CHALK_COLOURS.red),
				filledShape(ellipsePath(14, 6, 2), "#c98a1c"),
				filledShape(ellipsePath(19.5, 8, 2), "#3f9a72"),
			]),
		);
}
