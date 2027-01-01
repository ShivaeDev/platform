import { expect, it } from "vitest";
import { pieceSvgPaths } from "#client/pieceSvgPaths.ts";

it("starts the path of each piece where the piece before it ended, and takes the last one to the end of the line", () => {
	const pieces = [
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

	expect(pieceSvgPaths(pieces)).toStrictEqual(["M0 0Q0 0 25 0", "M25 0Q50 0 75 0Q100 0 125 0Q150 0 175 0L200 0"]);
});
