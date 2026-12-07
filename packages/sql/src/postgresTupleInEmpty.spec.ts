import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { queries, queryTables, sourceRows } from "#test/queries.ts";
import { SourceRow } from "#test/queryModels.ts";
import { tupleIn } from "#tupleIn.ts";

const noTuples = tupleIn(SourceRow, ["sourceKey", "amount"], [], { "amount": "text", "sourceKey": "int4" });

queries.it("findMany with an empty tuple list reads no sources", [queryTables("sources"), sourceRows()], function* ({ findSources }) {
	const found = yield* findSources({ where: noTuples });

	expect(found).toStrictEqual([]);
});

queries.it(
	"a select with an empty tuple list copies no sources",
	[queryTables("copies", "sources"), sourceRows()],
	function* ({ copies, copySelected, lastResult }) {
		yield* copySelected({ where: noTuples });

		yield* outcomes([
			["copied rows returned", () => lastResult(), []],
			["stored copies", () => copies(), []],
		]);
	},
);

queries.it("delete with an empty tuple list keeps every source", [queryTables("sources"), sourceRows()], function* ({ deleteSources, sources }) {
	yield* deleteSources(noTuples);

	expect(yield* sources()).toStrictEqual([
		{ amount: 10, displayName: "first", sourceKey: 1, status: "flaky" },
		{ amount: 20, displayName: "second", sourceKey: 2, status: "flaky" },
		{ amount: 30, displayName: "stable", sourceKey: 3, status: "stable" },
		{ amount: 40, displayName: "fourth", sourceKey: 4, status: "flaky" },
	]);
});
