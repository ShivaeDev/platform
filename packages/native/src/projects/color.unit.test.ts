import { expect, it } from "vitest";
import { storyboardColor } from "#projects/color.ts";

it("names a color's channels as Xcode's storyboards do, from 0 to 1", () => {
	expect(storyboardColor("#ff0033")).toBe(
		'red="1.0000000000" green="0.0000000000" blue="0.2000000000" alpha="1" colorSpace="custom" customColorSpace="sRGB"',
	);
});
