import { expect, it } from "vitest";
import { rowsFor } from "#client/belt/rowsFor.ts";

it("takes more rows once the notes no longer fit", () => {
	function rowsOf(count: number) {
		return rowsFor(
			Array.from({ length: count }, (_, index) => index),
			8,
		);
	}

	expect([1, 72, 73, 500, 5000].map(rowsOf)).toStrictEqual([3, 3, 4, 8, 12]);
});
