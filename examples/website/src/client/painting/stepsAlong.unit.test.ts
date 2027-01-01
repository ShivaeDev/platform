import { expect, it } from "vitest";
import { stepsAlong } from "#client/painting/stepsAlong.ts";

const SPACING = 20;

it("keeps the steps of a line that grows where they are", () => {
	const line = [
		[0, 0],
		[30, 40],
	] as const;
	const longerLine = [...line, [30, 100]] as const;

	const steps = stepsAlong(line, SPACING, { from: 0, to: 50 });

	expect(steps).toStrictEqual([
		{ index: 0, x: 0, y: 0 },
		{ index: 1, x: 12, y: 16 },
		{ index: 2, x: 24, y: 32 },
	]);
	expect(stepsAlong(longerLine, SPACING, { from: 0, to: 110 }).slice(0, 3)).toStrictEqual(steps);
});
