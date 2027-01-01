import { expect, it } from "vitest";
import { groupBlocks } from "#client/groupBlocks.ts";

// The arguments are the oldest and the newest block of chalk notes that the page reads. Each list in the result is read by one query.
it("has nothing to read when the newest block comes before the oldest", () => {
	expect(groupBlocks(0, -1)).toStrictEqual([]);
});

it("lists the newest blocks one by one and older ones in full groups of four", () => {
	expect(groupBlocks(5, 6)).toStrictEqual([[6], [5]]);
	expect(groupBlocks(2, 10)).toStrictEqual([[10], [9], [8], [4, 5, 6, 7], [0, 1, 2, 3]]);
});

it("lists the blocks of a new group also one by one until the third block after it, so that none is missing while the group loads", () => {
	expect(groupBlocks(4, 8)).toStrictEqual([[8], [7], [6], [5], [4], [4, 5, 6, 7]]);
	expect(groupBlocks(4, 9)).toStrictEqual([[9], [8], [7], [6], [5], [4], [4, 5, 6, 7]]);
	expect(groupBlocks(4, 10)).toStrictEqual([[10], [9], [8], [4, 5, 6, 7]]);
});
