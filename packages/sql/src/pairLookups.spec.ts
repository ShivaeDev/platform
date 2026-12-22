import { expect } from "vitest";
import { indexedPairs, queries, queryTables } from "#test/queries.ts";
import { PartialRow } from "#test/queryModels.ts";
import { tupleIn } from "#tupleIn.ts";

const types = { a: "text", b: "text" } as const;

// 33,000 pairs are 66,000 values. A statement takes at most 65,535 parameters, and a lookup beyond that once took production down.
queries.it("33,000 pairs fit into one lookup", [queryTables("partialRows")], function* ({ findPartialRows, savePartialRows }) {
	const pairs = Array.from({ length: 33_000 }, (_, index) => [`row-${index}`, index] as const);
	yield* savePartialRows([
		{ a: "row-32999", b: 32_999, kind: "X", value: 10 },
		{ a: "row-32999", b: 1, kind: "X", value: 10 },
	]);

	const found = yield* findPartialRows({ select: ["a", "b"], where: tupleIn(PartialRow, ["a", "b"], pairs, types) });

	expect(found).toStrictEqual([{ a: "row-32999", b: 32_999 }]);
});

queries.it(
	"a pair lookup uses both columns of the index",
	[queryTables("partialRows"), indexedPairs()],
	function* ({ findPartialRows, pairIndexPlan }) {
		const pairs = [["stored-1", 1] as const, ["stored-27", 27] as const];

		yield* findPartialRows({ select: ["a", "b"], where: tupleIn(PartialRow, ["a", "b"], pairs, types) });

		expect(yield* pairIndexPlan()).toStrictEqual([expect.stringMatching(/a = .* AND .*b = /u)]);
	},
);
