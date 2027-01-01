import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";
import { art } from "#client/scenes/art.ts";
import type { PARTS } from "#modules/chalk/shapes.ts";

type Part = (typeof PARTS)[number];

interface Contents<M, R1, R2> {
	readonly ask: View.Content<M, R1>;
	readonly bugs: View.Content<M, R1>;
	readonly flower: View.Content<M, R1>;
	readonly sheet: (part: Part) => View.Content<M, R2>;
}

export function wide<M>(h: Html.H<M>, name: "edge" | "ground", height: number) {
	return h.svg
		.class(name)
		.attrs({ "aria-hidden": "true", preserveAspectRatio: "xMidYMin slice", viewBox: `0 0 1600 ${height}` })
		.children(art(h, name));
}

function root<M>(h: Html.H<M>, way: "down" | "up") {
	return h.svg
		.class(`root-${way}`)
		.attrs({ "aria-hidden": "true", viewBox: "0 0 100 130" })
		.children(art(h, `root-${way}`));
}

const SCENES = [
	{ name: "ask", parts: ["ask-words", "ask-stage"] },
	{ name: "bugs", parts: ["bugs-stage", "bugs-words"] },
	{ name: "flower", parts: ["flower-words", "flower-stage", "flower-end"] },
] as const satisfies readonly { readonly name: string; readonly parts: readonly Part[] }[];

// The page is a chain: each scene stands on its own ground, and the roots of its plant hang down into the next one. The chalk lies over everything.
export function scenes<M, R1, R2>(h: Html.H<M>, { sheet, ...contents }: Contents<M, R1, R2>) {
	return SCENES.map(({ name, parts }) =>
		h.section
			.key(name)
			.class("scene", name)
			.children(
				name !== "ask" && [wide(h, "edge", 140), root(h, "up")],
				wide(h, "ground", 300),
				name !== "flower" && root(h, "down"),
				contents[name],
				parts.map(sheet),
			),
	);
}
