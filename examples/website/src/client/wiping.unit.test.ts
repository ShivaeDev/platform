import { DateTime } from "effect";
import { expect, it } from "vitest";
import { rubsOn } from "#client/rubsOn.ts";
import { goneUnder, rubsToSave, sending } from "#client/sending.ts";
import { type Pass, swiped } from "#client/wiping.ts";
import type { Chalk } from "#modules/chalk/shapes.ts";

const LINE: typeof Chalk.Type = {
	by: { colour: "pink", hat: "none", id: 1, name: "Pip" },
	checkedAt: null,
	colour: "blue",
	createdAt: DateTime.makeUnsafe(100),
	endedAt: null,
	id: 5,
	liveAt: DateTime.makeUnsafe(900),
	part: "forms",
	stage: "live",
	strokes: [
		[
			[0, 0],
			[100, 0],
			[200, 0],
		],
	],
	text: null,
	x: 0,
	y: 0,
};
const ACROSS = [0, 20, 40, 60, 80, 100, 120, 140, 160, 180, 200];
const BACK = ACROSS.toReversed();

function rubbed(ways: readonly (readonly number[])[], { at = 200, y = 0 } = {}) {
	return ways
		.flat()
		.reduce<readonly Pass[]>((now, x) => swiped(now, { at: DateTime.makeUnsafe(at), letters: new Map(), part: "forms", size: 60, x, y }, "me"), []);
}

function gone(passes: readonly Pass[]) {
	return goneUnder([LINE], passes, rubsOn([LINE], passes));
}

it("takes one pass for one way across, and more when the wiper comes back", () => {
	expect(rubbed([ACROSS])).toHaveLength(1);
	expect(rubbed([ACROSS, BACK]).length).toBeGreaterThan(1);
});

it("rubs a line that was begun before the wiper, even when its save came later, and none that was begun after it", () => {
	expect(rubsOn([LINE], rubbed([ACROSS])).get(5)).toHaveLength(1);
	expect(rubsOn([LINE], rubbed([ACROSS], { at: 50 })).size).toBe(0);
});

it("keeps the list of a note that the wiper does not touch, so that it is not drawn again", () => {
	const other = { ...LINE, id: 6, y: 900 };
	const first = rubsOn([LINE, other], [...rubbed([ACROSS]), ...rubbed([ACROSS], { y: 620 })]);
	const passes = [...(first.get(5) ?? []), ...(first.get(6) ?? []), ...rubbed([BACK], { y: 620 })];
	const next = rubsOn([LINE, other], passes, first);

	expect(next.get(5)).toBe(first.get(5));
	expect(next.get(6)).toHaveLength(2);
});

it("says that a line is gone once all of it was rubbed often enough", () => {
	expect(gone(rubbed([ACROSS, BACK]))).toStrictEqual([]);
	expect(gone(rubbed([ACROSS, BACK, ACROSS, BACK, ACROSS, BACK]))).toStrictEqual([5]);
});

it("sends a pass whole, without the points that lie on its way, and nothing when it lies over no chalk", () => {
	const passes = rubbed([ACROSS]);
	const rubs = rubsOn([LINE], passes);
	const half = sending(
		passes.map((pass) => ({ ...pass, points: pass.points.slice(0, 6) })),
		rubs,
	);
	const whole = sending(
		half.map((pass, index) => ({ ...pass, points: passes[index]?.points ?? [] })),
		rubs,
	);

	expect(rubsToSave(half, whole).map(({ points }) => points)).toStrictEqual([
		[
			[0, 0],
			[100, 0],
			[200, 0],
		],
	]);
	expect(rubsToSave(whole, sending(whole, rubs))).toStrictEqual([]);
	const beside = rubbed([ACROSS], { y: 200 });
	expect(rubsToSave(beside, sending(beside, rubsOn([LINE], beside)))).toStrictEqual([]);
});
