import { expect, it } from "vitest";
import { stepsOn } from "#client/painting/stepsOn.ts";

it("keeps every place of a line that gets longer, so that no drop jumps", () => {
	const short = [
		[0, 0],
		[30, 40],
	] as const;
	const long = [...short, [30, 100]] as const;

	const before = stepsOn(short, 20, { from: 0, to: 50 });

	expect(before).toStrictEqual([
		{ index: 0, x: 0, y: 0 },
		{ index: 1, x: 12, y: 16 },
		{ index: 2, x: 24, y: 32 },
	]);
	expect(stepsOn(long, 20, { from: 0, to: 110 }).slice(0, 3)).toStrictEqual(before);
});
