import { expect, it } from "vitest";
import { slotsOf } from "#client/belt/slotsOf.ts";

function places(...ids: readonly number[]) {
	return [...slotsOf(ids.map((id) => ({ id })))];
}

it("gives a new note the next place, and leaves the others where they are", () => {
	expect(places(7, 8)).toStrictEqual([
		[8, 8],
		[7, 7],
	]);
	expect(places(7, 8, 9)).toStrictEqual([
		[9, 9],
		[8, 8],
		[7, 7],
	]);
});

it("closes a wide gap by whole spans, so that everybody stays in their row", () => {
	expect(places(100, 40)).toStrictEqual([
		[100, 100],
		[40, 88],
	]);
});
