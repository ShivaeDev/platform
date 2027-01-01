import type { Html } from "effect/ui/html";
import type { SHEETS } from "#modules/chalk/shapes.ts";

// The shape of each sheet: how high it is when it is SHEET_WIDTH wide. On the page a sheet can have any size but always keeps this shape, so chalk
// stays on what it was drawn on.
export const SHEET_WIDTH = 376;
export const SHEET_HEIGHTS: Record<(typeof SHEETS)[number], number> = {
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

// An empty sheet. The page uses two of each: one holds the content of the page, and the other lies exactly over it and holds the chalk.
export function sheetFrame<M>(h: Html.H<M>, sheet: keyof typeof SHEET_HEIGHTS) {
	return h.div.class("sheet", sheet).style({ "--sheet-height-units": `${SHEET_HEIGHTS[sheet]}` });
}
