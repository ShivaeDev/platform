import { Schema } from "effect";
import { COLOURS, DRAWING_TOOLS, STRENGTHS, WIPING_TOOLS } from "#modules/chalk/shapes.ts";

export type Tool = (typeof DRAWING_TOOLS | typeof WIPING_TOOLS)[number];
type Strength = (typeof STRENGTHS)[number];

// What this visitor draws or wipes with now. `lastTool` is the tool they held most recently, which the draw button takes up again after they put it
// down.
export const ToolInHand = Schema.Struct({
	colour: Schema.Literals(COLOURS),
	lastTool: Schema.Literals([...DRAWING_TOOLS, ...WIPING_TOOLS]),
	strength: Schema.Literals(STRENGTHS),
	tool: Schema.Literals([...DRAWING_TOOLS, ...WIPING_TOOLS, "none"]),
});

export type ToolInHand = typeof ToolInHand.Type;

// Every length below is in thousandths of the width of a sheet, a region of the page that visitors draw on. `side` is chalk held flat, `drop` wipes
// with water. The wiper has no entry: it is equally large in pixels on every screen, so its stroke width is measured on the sheet it touches.
// `paintMargin` is how far from its path a stroke can leave paint; the stars scatter furthest, by a little more than the stroke width.
const TOOL_WIDTHS: Record<Exclude<Tool, "wiper">, Record<Strength, number>> = {
	chalk: { 1: 5, 2: 8, 3: 15 },
	drop: { 1: 44, 2: 74, 3: 118 },
	pencil: { 1: 2.4, 2: 3.6, 3: 5.6 },
	side: { 1: 30, 2: 52, 3: 84 },
	smudge: { 1: 60, 2: 90, 3: 130 },
	spray: { 1: 56, 2: 96, 3: 150 },
	stars: { 1: 26, 2: 44, 3: 72 },
};

export function toolWidth(tool: Exclude<Tool, "wiper">, strength: Strength) {
	return TOOL_WIDTHS[tool][strength];
}

const LONGEST_SPRAY_DRIP = 200;
const SCATTER_IN_STROKE_WIDTHS = 1.2;
const ROUGH_EDGE_MARGIN = 8;

export function paintMargin(tool: Tool, strength: Strength, strokeWidth: number) {
	const isDripping = tool === "spray" && strength === 3;
	return isDripping ? LONGEST_SPRAY_DRIP : strokeWidth * SCATTER_IN_STROKE_WIDTHS + ROUGH_EDGE_MARGIN;
}

export const isDrawingTool = Schema.is(Schema.Literals(DRAWING_TOOLS));
export const isWipingTool = Schema.is(Schema.Literals(WIPING_TOOLS));
