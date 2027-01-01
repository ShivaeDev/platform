import type { Html } from "effect/ui/html";
import type { PARTS } from "#modules/chalk/shapes.ts";

// How high each sheet is when it is 376 wide. Its shape is the same on every screen, so chalk stays on what it was drawn on.
export const HEIGHTS: Record<(typeof PARTS)[number], number> = {
	"ask-stage": 372,
	"ask-words": 380,
	"bugs-stage": 372,
	"bugs-words": 206,
	"flower-end": 96,
	"flower-stage": 414,
	"flower-words": 178,
	"secret-stage": 236,
	"secret-words": 372,
	"tunnel-stage": 190,
	"tunnel-words": 190,
};

// The scene draws a part on one of these, and the chalk of that part lies on another one right over it.
export function sheetOf<M>(h: Html.H<M>, part: keyof typeof HEIGHTS) {
	return h.div.class("sheet", part).style({ "--tall": `${HEIGHTS[part]}` });
}
