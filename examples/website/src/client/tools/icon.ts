import type { Html } from "effect/ui/html";
import { bar, filled, round, type Shape, shapesOf, stroked } from "#client/creature/shapesOf.ts";
import { INK as INKS } from "#client/ink.ts";
import type { Tool } from "#client/tools/toolbox.ts";

const INK = "var(--ink)";

const ICONS: Record<Tool, readonly Shape[]> = {
	chalk: [stroked("M6 22 20 8", INK, 7), stroked("M2 26q3-2 5-1", INK, 1.6)],
	drop: [filled("M14 2C19 9 23 13 23 18a9 9 0 0 1-18 0C5 13 9 9 14 2Z", "#9fd4e8"), stroked("M9.5 18q.5 4.5 4.5 5", "#fff", 2.2)],
	pencil: [
		stroked("M9 19 21 7", "#e6a653", 6),
		stroked("m22 6 1.4-1.4", "#e88d7c", 6),
		filled("M3 25 5.9 17.9 10.1 22.1Z", "#f3e3c6"),
		filled("m3 25 1.2-3 1.8 1.8Z", INK),
	],
	side: [filled(bar(3, 3, 22, 9, 3.5), INK), stroked("M5 16h5m2.5 0h1m3 0h5M4 20h3m3 0h6m3 0h2M7 24h5m3 0h1m3 0h3", INK, 2.2)],
	smudge: [
		filled("M9 26c-3-4-4-8-3-10l3 2V6a2.5 2.5 0 0 1 5 0v7l7 1.5c2 .5 3 2 2.5 4L22 26Z", "#f0c9a4"),
		stroked("M3 4q3-3 6-1M17 4q4-3 8 0", "#9fcdf0", 2.2),
	],
	spray: [
		filled(bar(11, 11, 13, 16, 3), INK),
		filled("M11 17h13v4H11z", "#1b2225", ".35"),
		filled("M12.5 11q0-4 5-4t5 4z", "#8ea5a5"),
		filled(bar(15, 3, 5, 4, 1), "#e4e1d6"),
		filled(`${round(10, 5, 1.4)}${round(6, 2.5, 1.2)}${round(6, 7, 1.5)}${round(2, 5, 1.2)}${round(2.5, 10, 1.3)}`, INK),
	],
	stars: [
		filled("M16 3c1 7 3 9 10 10-7 1-9 3-10 10-1-7-3-9-10-10 7-1 9-3 10-10Z", INK),
		filled(`M5 18c.5 3 1.5 4 4.5 4.5C6.5 23 5.5 24 5 27c-.5-3-1.5-4-4.5-4.5C3.5 22 4.5 21 5 18Z${round(6, 5, 1.6)}`, INK, ".75"),
	],
	wiper: [filled(bar(2, 7, 24, 8, 2.5), "#a27e54"), filled(bar(2, 14, 24, 7, 2), "#e4e1d6")],
};

export function toolIcon<M>(h: Html.H<M>, tool: Tool) {
	return h.svg.attrs({ "aria-hidden": "true", viewBox: "0 0 28 28" }).children(shapesOf(h, ICONS[tool]));
}

// The colours to choose from, as dots around the thumb.
export function palette<M>(h: Html.H<M>) {
	return h.svg
		.attrs({ "aria-hidden": "true", viewBox: "0 0 28 28" })
		.children(
			shapesOf(h, [
				filled(
					"M14 2C7 2 2 7.500 2 14s5 12 11.500 12c2 0 3-1.200 2.500-3-.6-2 .5-3.500 2.500-3.500h3c3 0 4.500-2.500 4.500-5.500C26 7 20.500 2 14 2Z",
					"#e4e1d6",
				),
				filled(round(6.5, 14, 2), INKS.sea),
				filled(round(8.5, 8.5, 2), INKS.red),
				filled(round(14, 6, 2), "#c98a1c"),
				filled(round(19.5, 8, 2), "#3f9a72"),
			]),
		);
}
