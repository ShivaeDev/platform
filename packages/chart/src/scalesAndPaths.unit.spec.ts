import { describe, expect, it } from "vitest";
import { areaPath, linePath } from "#linePath.ts";
import { timeInWords } from "#timeInWords.ts";
import { valueScale } from "#valueScale.ts";

describe("valueScale", () => {
	it.each([
		["starts at zero", [120, 480], {}, [0, 200, 400, 600]],
		["covers the values alone when asked to", [78.8, 80.6], { zero: false }, [78.5, 79, 79.5, 80, 80.5, 81]],
		["goes below zero", [-3, 5], {}, [-4, -2, 0, 2, 4, 6]],
		["takes the steps of a clock", [150_000], { time: true }, [0, 60_000, 120_000, 180_000]],
		["has an axis before the first value", [], {}, [0, 0.5, 1]],
		["has an axis for a value that never changes", [80, 80], { words: String, zero: false }, [79, 80, 81]],
	])("%s", (_, values, options, ticks) => {
		expect(valueScale(values, options).ticks).toStrictEqual(ticks);
	});

	it("places a value between the ends", () => {
		expect(valueScale([-3, 5]).at(1)).toBe(0.5);
	});
});

describe("paths", () => {
	const points = [
		{ x: 0, y: 0 },
		{ x: 0.5, y: 1 },
		{ x: 1, y: 0.5 },
	];

	it("steps to a value only when it is reached", () => {
		expect(linePath(points, true)).toBe("M0,1000H500V0H1000V500");
	});

	it("fills from one edge to the other", () => {
		expect(areaPath(points, points.slice(0, 1))).toBe("M0,1000L500,0L1000,500L0,1000Z");
	});
});

describe("timeInWords", () => {
	it.each([
		[0, "0s"],
		[240, "240ms"],
		[1500, "1.5s"],
		[59_960, "1m"],
		[192_000, "3m 12s"],
		[7_500_000, "2h 5m"],
		[187_200_000, "2d 4h"],
		[-90_000, "-1m 30s"],
	])("%s", (millis, words) => {
		expect(timeInWords(millis)).toBe(words);
	});
});
