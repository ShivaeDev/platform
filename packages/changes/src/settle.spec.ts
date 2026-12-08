import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { changes } from "#test/kit.ts";

for (const work of ["record bob's change", "open a transaction for bob's order"] as const) {
	changes.it(
		`a fiber that outlives ada's transaction and then tries to ${work} dies, leaving only ada's order committed and published`,
		[],
		function* ({ saveOrderLeavingStraggler, stragglerResumes, stragglerEnding, committedRows, published }) {
			yield* saveOrderLeavingStraggler("ada", work);
			expect(yield* published()).toStrictEqual([["ada:orders"]]);

			yield* stragglerResumes();

			yield* outcomes([
				["committed rows", () => committedRows(), ["ada's order"]],
				["how the straggler ended", () => stragglerEnding(), "died"],
				["published changes", () => published(), [["ada:orders"]]],
			]);
		},
	);
}
