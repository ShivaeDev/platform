import { describe, expect, it } from "vitest";
import { areaPath, linePath } from "#linePath.ts";
import { stacked } from "#stacked.ts";
import { valueScale } from "#valueScale.ts";

describe("valueScale", () => {
	it.each([
		["starts at zero", [120, 480], {}, [0, 200, 400, 600]],
		["covers the values alone when asked to", [78.8, 80.6], { fit: true }, [78.5, 79, 79.5, 80, 80.5, 81]],
		["goes below zero", [-3, 5], {}, [-4, -2, 0, 2, 4, 6]],
		["takes the steps of minutes", [150], { steps: [15, 30, 60] }, [0, 60, 120, 180]],
		["has an axis before the first value", [], {}, [0, 0.5, 1]],
		["has an axis for a value that never changes", [80, 80], { fit: true }, [80, 100, 120, 140, 160]],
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
		expect(linePath(points, "step")).toBe("M0,1000H500V0H1000V500");
	});

	it("fills steps along both edges", () => {
		expect(areaPath(points, points, "step")).toBe("M0,1000H500V0H1000V500L1000,500V0H500V1000H0Z");
	});

	it("bends flat through a peak, so it never shows more than the highest value", () => {
		expect(linePath(points, "smooth")).toBe("M0,1000C166.67,666.67 333.33,0 500,0C666.67,0 833.33,333.33 1000,500");
	});
});

describe("stacked", () => {
	it("puts losses below zero and gains above, wherever they stand in the list", () => {
		const series = [4, -2, 3, -1].map((amount) => ({ name: `${amount}`, value: () => amount }));
		expect(stacked([null], series).flat()).toStrictEqual([
			{ from: 0, to: 4 },
			{ from: 0, to: -2 },
			{ from: 4, to: 7 },
			{ from: -2, to: -3 },
		]);
	});
});
