import { expect, it } from "vitest";
import type { Touch } from "#client/chalkPointer.ts";
import { type Pen, touched } from "#client/pen.ts";

function after(...touches: readonly (readonly [Touch["phase"], number, number])[]) {
	return touches.reduce<typeof Pen.Type | null>((pen, [phase, x, y]) => touched(pen, "hero", { phase, x, y, yInPart: y * 2 }), null);
}

it("takes a tap for a place to write", () => {
	expect(after(["down", 100, 50], ["up", 100, 50])).toStrictEqual({ down: false, part: "hero", strokes: [], top: 50, x: 100, y: 100 });
});

it("keeps what is drawn next to where it began, also to its left, and adds a second stroke", () => {
	const heart = after(
		["down", 100, 50],
		["move", 90, 60],
		["move", 110, 70],
		["up", 110, 70],
		["down", 120, 50],
		["move", 130, 50],
		["move", 140, 50],
		["up", 140, 50],
	);

	expect(heart?.strokes).toStrictEqual([
		[
			[0, 0],
			[-10, 10],
			[10, 20],
		],
		[
			[20, 0],
			[30, 0],
			[40, 0],
		],
	]);
});

it("leaves nothing behind when a finger turns out to scroll the page", () => {
	expect(after(["down", 100, 50], ["move", 100, 70], ["lost", 100, 90])).toBeNull();
});
