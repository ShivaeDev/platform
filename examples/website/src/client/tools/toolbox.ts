import { Schema } from "effect";
import { CHALKS, COLOURS, STRENGTHS, WIPERS } from "#modules/chalk/shapes.ts";

export type Tool = (typeof CHALKS | typeof WIPERS)[number];
type Strength = (typeof STRENGTHS)[number];

// What this window has in its hand, and what it takes again once its hand is empty.
export const Hand = Schema.Struct({
	colour: Schema.Literals(COLOURS),
	last: Schema.Literals([...CHALKS, ...WIPERS]),
	strength: Schema.Literals(STRENGTHS),
	tool: Schema.Literals([...CHALKS, ...WIPERS, "none"]),
});

export type Held = typeof Hand.Type;

type Sizes = Record<Strength, number>;

// How wide each tool is, in thousandths of the sheet's width. A wiper is as wide on every screen, so it says its own size.
const WIDTHS: Record<Exclude<Tool, "wiper">, Sizes> = {
	chalk: { 1: 5, 2: 8, 3: 15 },
	drop: { 1: 44, 2: 74, 3: 118 },
	pencil: { 1: 2.4, 2: 3.6, 3: 5.6 },
	side: { 1: 30, 2: 52, 3: 84 },
	smudge: { 1: 60, 2: 90, 3: 130 },
	spray: { 1: 56, 2: 96, 3: 150 },
	stars: { 1: 26, 2: 44, 3: 72 },
};

export function widthOf(tool: Exclude<Tool, "wiper">, strength: Strength) {
	return WIDTHS[tool][strength];
}

const DRIPS = 200;

export function reachOf(tool: Tool, strength: Strength, width: number) {
	return tool === "spray" && strength === 3 ? DRIPS : width * 1.2 + 8;
}

export const isChalk = Schema.is(Schema.Literals(CHALKS));
export const isWiper = Schema.is(Schema.Literals(WIPERS));
