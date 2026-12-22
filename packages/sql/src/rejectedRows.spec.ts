import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { jsonColumns, storedByAnotherClient } from "#test/jsonColumns.ts";
import { dashboardRows, lineAmountIsText, queries, queryTables, reportScoreIsInvalid } from "#test/queries.ts";

const REFUSED = "failed with a schema error";

queries.it(
	"a stored number that is no number fails every read instead of reaching the screen",
	[queryTables("lines"), lineAmountIsText("not-a-number"), dashboardRows(), reportScoreIsInvalid()],
	function* ({ aggregateLines, findLine, findLines, latestLines, listReports }) {
		yield* outcomes([
			["findMany", () => findLines({}), REFUSED],
			["findOne", () => findLine({}), REFUSED],
			["latestPerGroup", () => latestLines({ limit: 1, orderBy: [{ direction: "desc", field: "id" }], partitionBy: ["name"] }), REFUSED],
			["aggregate", () => aggregateLines({ aggregates: { highest: { max: "amount" } }, groupBy: ["name"] }), REFUSED],
			["join", () => listReports("2026-10-25T10:00:00Z"), REFUSED],
		]);
	},
);

jsonColumns.it("a stored JSON value of the wrong shape fails the read", [storedByAnotherClient("[1]")], function* ({ jsonMessage, jsonbMessage }) {
	yield* outcomes([
		["json column", () => jsonMessage(), REFUSED],
		["jsonb column", () => jsonbMessage(), REFUSED],
	]);
});
