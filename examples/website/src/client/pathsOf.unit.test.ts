import { expect, it } from "vitest";
import { pathsOf } from "#client/pathsOf.ts";

it("draws a line on from piece to piece", () => {
	const strokes = [
		[
			[0, 0],
			[50, 0],
		],
		[
			[100, 0],
			[150, 0],
			[200, 0],
		],
	] as const;

	expect(pathsOf(strokes)).toStrictEqual(["M0 0Q0 0 25 0", "M25 0Q50 0 75 0Q100 0 125 0Q150 0 175 0L200 0"]);
});
