import type { Html } from "effect/ui/html";
import { glyph } from "#client/belt/glyph.ts";
import type { leaving } from "#client/belt/leaving.ts";
import { INK } from "#client/ink.ts";

const LANES = 3;

// The last ten seconds on the page. Everybody goes alone, as far as their own time has come.
export function walk<M>(h: Html.H<M>, walks: ReturnType<typeof leaving>["walks"]) {
	return h.ol
		.key("walk")
		.class("walk")
		.children(
			walks.map(({ note: { colour, id, stage, strokes, text }, way }) =>
				h.li
					.key(`${id}`)
					.class(stage === "swept" && "swept")
					.style({ "--ink": INK[colour], "--lane": `${id % LANES}`, "--way": `${way}` })
					.children(h.lazy(glyph, { strokes, text })),
			),
		);
}
