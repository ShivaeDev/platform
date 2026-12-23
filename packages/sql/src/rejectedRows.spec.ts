import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { jsonColumns, storedByAnotherClient } from "#test/jsonColumns.ts";
import { dashboardRows, lineAmountIsText, queries, queryTables, reportScoreIsInvalid } from "#test/queries.ts";

queries.it(
	"a stored number that is no number fails every read instead of reaching the screen",
	[queryTables("lines"), lineAmountIsText("not-a-number"), dashboardRows(), reportScoreIsInvalid()],
	function* ({ aggregateLines, findLine, findLines, latestLines, listReports }) {
		yield* outcomes([
			["findMany", () => findLines({}), "failed with a schema error at 0.amount"],
			["findOne", () => findLine({}), "failed with a schema error at 0.amount"],
			[
				"latestPerGroup",
				() => latestLines({ limit: 1, orderBy: [{ direction: "desc", field: "id" }], partitionBy: ["name"] }),
				"failed with a schema error at 0.amount",
			],
			[
				"aggregate",
				() => aggregateLines({ aggregates: { highest: { max: "amount" } }, groupBy: ["name"] }),
				"failed with a schema error at 0.highest",
			],
			["join", () => listReports("2026-10-25T10:00:00Z"), "failed with a schema error at 1.score"],
		]);
	},
);

jsonColumns.it("a stored JSON value of the wrong shape fails the read", [storedByAnotherClient("[1]")], function* ({ jsonMessage, jsonbMessage }) {
	yield* outcomes([
		["json column", () => jsonMessage(), "failed with a schema error at 0.message"],
		["jsonb column", () => jsonbMessage(), "failed with a schema error at 0.indexed"],
	]);
});
