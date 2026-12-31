import { expect, it } from "vitest";
import { goneUnder, rubsToSave, sending } from "#client/sending.ts";
import { type Pass, swiped } from "#client/wiping.ts";

const LINE = new Map([
	[
		5,
		[
			[0, 0],
			[100, 0],
			[200, 0],
		] as const,
	],
]);
const ACROSS = [0, 20, 40, 60, 80, 100, 120, 140, 160, 180, 200];

function rubbed(ways: readonly (readonly number[])[], y = 0) {
	return ways.flat().reduce<readonly Pass[]>((now, x) => swiped(now, { letters: new Map(), part: "forms", size: 60, x, y }, LINE, "me"), []);
}

it("takes one pass for one way across, and more when the wiper comes back", () => {
	expect(rubbed([ACROSS])).toHaveLength(1);
	expect(rubbed([ACROSS, ACROSS.toReversed()]).length).toBeGreaterThan(1);
});

it("says that a line is gone once all of it was rubbed often enough", () => {
	const back = ACROSS.toReversed();

	expect(goneUnder(rubbed([ACROSS, back]), new Map())).toStrictEqual([]);
	expect(goneUnder(rubbed([ACROSS, back, ACROSS, back, ACROSS, back]), new Map())).toStrictEqual([5]);
});

it("sends a pass whole, without the points that lie on its way, and nothing when it touched no chalk", () => {
	const passes = rubbed([ACROSS]);
	const half = sending(passes.map((pass) => ({ ...pass, points: pass.points.slice(0, 6) })));
	const whole = sending(half.map((pass, index) => ({ ...pass, points: passes[index]?.points ?? [] })));

	expect(rubsToSave(half, whole).map(({ points }) => points)).toStrictEqual([
		[
			[0, 0],
			[100, 0],
			[200, 0],
		],
	]);
	expect(rubsToSave(whole, sending(whole))).toStrictEqual([]);
	const beside = rubbed([ACROSS], 200);
	expect(rubsToSave(beside, sending(beside))).toStrictEqual([]);
});
