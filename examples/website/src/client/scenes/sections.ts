import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";
import { art } from "#client/scenes/art.ts";
import type { SHEETS } from "#modules/chalk/shapes.ts";

type Sheet = (typeof SHEETS)[number];

interface SceneContents<M, ContentServices, SheetServices> {
	readonly ask: View.Content<M, ContentServices>;
	readonly bugs: View.Content<M, ContentServices>;
	readonly flower: View.Content<M, ContentServices>;
	readonly renderSheet: (sheet: Sheet) => View.Content<M, SheetServices>;
}

const STRIP_WIDTH = 1600;
const STRIP_HEIGHTS = { edge: 140, ground: 300 };

const SCENES = [
	{ name: "ask", sheets: ["ask-words", "ask-stage"] },
	{ name: "bugs", sheets: ["bugs-stage", "bugs-words"] },
	{ name: "flower", sheets: ["flower-words", "flower-stage", "flower-end"] },
] as const satisfies readonly { readonly name: string; readonly sheets: readonly Sheet[] }[];

// Soil across the whole width of the page: "ground" is what a scene stands on, "edge" is the soil of the scene above, at the top of the next one.
export function groundStrip<M>(h: Html.H<M>, name: keyof typeof STRIP_HEIGHTS) {
	return h.svg
		.class(name)
		.attrs({ "aria-hidden": "true", preserveAspectRatio: "xMidYMin slice", viewBox: `0 0 ${STRIP_WIDTH} ${STRIP_HEIGHTS[name]}` })
		.children(art(h, name));
}

function plantRoot<M>(h: Html.H<M>, name: "root-down" | "root-up") {
	return h.svg.class(name).attrs({ "aria-hidden": "true", viewBox: "0 0 100 130" }).children(art(h, name));
}

// The three scenes of the page, one below the other. The root of each scene's plant grows down ("root-down") and goes on at the top of the next
// scene ("root-up"). `renderSheet` draws the chalk of visitors, which lies over the content of the scene.
export function sections<M, ContentServices, SheetServices>(
	h: Html.H<M>,
	{ renderSheet, ...contents }: SceneContents<M, ContentServices, SheetServices>,
) {
	return SCENES.map(({ name, sheets }) => {
		const isFirst = name === "ask";
		const isLast = name === "flower";
		return h.section
			.key(name)
			.class("scene", name)
			.children(
				!isFirst && [groundStrip(h, "edge"), plantRoot(h, "root-up")],
				groundStrip(h, "ground"),
				!isLast && plantRoot(h, "root-down"),
				contents[name],
				sheets.map(renderSheet),
			);
	});
}
