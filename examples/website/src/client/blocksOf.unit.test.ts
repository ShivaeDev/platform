import { expect, it } from "vitest";
import { blocksOf } from "#client/blocksOf.ts";

it("reads the newest blocks one by one and older ones four at a time", () => {
	expect(blocksOf(0, -1)).toStrictEqual([]);
	expect(blocksOf(5, 6)).toStrictEqual([[6], [5]]);
	expect(blocksOf(2, 10)).toStrictEqual([[10], [9], [8], [4, 5, 6, 7], [0, 1, 2, 3]]);
});

it("reads four blocks together before it lets go of each of them", () => {
	expect(blocksOf(4, 8)).toStrictEqual([[8], [7], [6], [5], [4], [4, 5, 6, 7]]);
	expect(blocksOf(4, 9)).toStrictEqual([[9], [8], [7], [6], [5], [4], [4, 5, 6, 7]]);
});
