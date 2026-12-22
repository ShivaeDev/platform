import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { indexedRuns, queries, queryTables } from "#test/queries.ts";

queries.it(
	"each group gives its highest rows after the filter, ties go to the second field, and rows without a group form their own",
	[queryTables("lines")],
	function* ({ latestLines, saveLines }) {
		yield* saveLines([
			{ amount: 2, name: "kept", note: "build" },
			{ amount: 1, name: "kept", note: "build" },
			{ amount: 2, name: "kept", note: "build" },
			{ amount: 2, name: "kept", note: "build" },
			{ amount: 9, name: "hidden", note: "build" },
			{ amount: 1, name: "kept", note: "deploy" },
			{ amount: 1, name: "kept", note: null },
		]);

		const latest = yield* latestLines({
			limit: 2,
			orderBy: [
				{ direction: "desc", field: "amount" },
				{ direction: "desc", field: "id" },
			],
			partitionBy: ["note"],
			where: { name: "kept" },
		});

		expect(latest).toStrictEqual([
			{ amount: 2, id: 4, name: "kept", note: "build" },
			{ amount: 2, id: 3, name: "kept", note: "build" },
			{ amount: 1, id: 6, name: "kept", note: "deploy" },
			{ amount: 1, id: 7, name: "kept", note: null },
		]);
	},
);

const newest = { orderBy: [{ direction: "desc", field: "id" }], partitionBy: ["repository", "workflow"] } as const;

queries.it(
	"the newest completed runs of each named repository and workflow are read without walking through the older ones",
	[queryTables("runs"), indexedRuns()],
	function* ({ latestRuns, readPlan }) {
		const read = yield* latestRuns({
			...newest,
			limit: 2,
			where: { repository: { in: [3, 1, 3] }, status: "completed", workflow: { in: [null, "build"] } },
		});

		yield* outcomes([
			[
				"newest runs",
				read,
				["1 build 1000", "1 build 998", "1 none 3000", "1 none 2998", "3 build 7000", "3 build 6998", "3 none 9000", "3 none 8998"],
			],
			["plan", () => readPlan(), { rankedByWindow: false, rowsRead: 8, scans: ["Index Scan"] }],
			["of no repository", () => latestRuns({ ...newest, limit: 2, where: { repository: { in: [] } } }), []],
		]);
	},
);

queries.it(
	"with only the repository named, each of its workflows still gives its newest run",
	[queryTables("runs"), indexedRuns()],
	function* ({ latestRuns }) {
		const read = yield* latestRuns({ ...newest, limit: 1, where: { repository: 1 } });

		expect(read).toStrictEqual(["1 build 1000", "1 deploy 2000", "1 none 3000"]);
	},
);
