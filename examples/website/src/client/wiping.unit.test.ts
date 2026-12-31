import { DateTime } from "effect";
import { expect, it } from "vitest";
import { type Pass, swiped, unsent } from "#client/wiping.ts";
import type { Chalk } from "#modules/chalk/shapes.ts";

const LINE: typeof Chalk.Type = {
	by: { colour: "pink", hat: "none", id: 1, name: "Pip" },
	checkedAt: null,
	colour: "blue",
	createdAt: DateTime.makeUnsafe(0),
	endedAt: null,
	id: 5,
	liveAt: null,
	part: "forms",
	rubs: [],
	stage: "live",
	strokes: [
		[
			[0, 0],
			[100, 0],
			[200, 0],
		],
	],
	text: null,
	wipedAt: null,
	wiper: null,
	x: 100,
	y: 0,
};
const ACROSS = [0, 20, 40, 60, 80, 100, 120, 140, 160, 180, 200];

function rubbed(ways: readonly (readonly number[])[], y = 0) {
	const passes = ways.flat().reduce<readonly Pass[]>((now, x) => swiped(now, [LINE], { touches: [{ id: 5, marks: [], size: 60, x, y }] }, "me"), []);
	return { passes, rubs: unsent(passes, [{ ...LINE, rubs: passes }]) };
}

it("takes one pass for one way across, and more when the wiper comes back", () => {
	expect(rubbed([ACROSS]).passes).toHaveLength(1);
	expect(rubbed([ACROSS, ACROSS.toReversed()]).passes.length).toBeGreaterThan(1);
	expect(rubbed([ACROSS], 200).passes).toHaveLength(0);
});

it("says that a line is gone once all of it was rubbed often enough", () => {
	const back = ACROSS.toReversed();

	expect(rubbed([ACROSS, back]).rubs.some(({ gone }) => gone)).toBe(false);
	expect(rubbed([ACROSS, back, ACROSS, back, ACROSS, back]).rubs.some(({ gone }) => gone)).toBe(true);
});
