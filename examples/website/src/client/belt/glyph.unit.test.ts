import { expect, it } from "vitest";
import { outline } from "#client/belt/glyph.ts";

it("fits a line into its place, whatever its size", () => {
	expect(
		outline([
			[
				[100, 50],
				[300, 50],
			],
			[[500, 150]],
		]),
	).toBe("M-10.0 -2.5L0.0 -2.5L10.0 2.5");
});

it("keeps both ends of a long line, and draws a dot as a dot", () => {
	const long = Array.from({ length: 401 }, (_, x): [number, number] => [x, 0]);

	expect(outline([long])).toMatch(/^M-10\.0 .*L10\.0 0\.0$/u);
	expect(outline([long]).split("L").length).toBeLessThan(30);
	expect(outline([[[7, 7]]])).toBe("M0.0 0.0h0.1");
});
