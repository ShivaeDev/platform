import { BigDecimal, Effect } from "effect";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { indexedRuns, queries, testResults } from "#test/queries.ts";
import { queryPlan } from "#test/queryPlan.ts";

queries.it("a summary counts the rows of each group and gives its smallest and largest value", [testResults], function* ({ results }) {
	yield* outcomes([
		[
			"every file",
			() =>
				results.aggregate({
					aggregates: { first: { min: "project" }, heaviest: { max: "weight" }, tests: { count: "*" }, weighed: { count: "weight" } },
					groupBy: ["file"],
					orderBy: [{ direction: "asc", field: "file" }],
				}),
			[
				{ file: "a.test.ts", first: "api", heaviest: BigDecimal.fromStringUnsafe("9007199254740993.125"), tests: 3, weighed: 2 },
				{ file: "b.test.ts", first: "web", heaviest: BigDecimal.fromStringUnsafe("0.25"), tests: 1, weighed: 1 },
				{ file: "c.test.ts", first: "api", heaviest: null, tests: 1, weighed: 0 },
			],
		],
		[
			"the two slowest files",
			() =>
				results.aggregate({
					aggregates: { longest: { max: "durationMs" } },
					groupBy: ["file"],
					limit: 2,
					orderBy: [{ direction: "desc", field: "longest" }],
				}),
			[
				{ file: "a.test.ts", longest: 20 },
				{ file: "b.test.ts", longest: 9 },
			],
		],
		[
			"the file with the most tests",
			() =>
				results.aggregate({ aggregates: { tests: { count: "*" } }, groupBy: ["file"], limit: 1, orderBy: [{ direction: "desc", field: "tests" }] }),
			[{ file: "a.test.ts", tests: 3 }],
		],
	]);
});

queries.it(
	"each group gives its highest rows after the filter, ties go to the second field, and rows without a group form their own",
	[],
	function* ({ lines }) {
		yield* lines.insertMany([
			{ amount: 2, name: "kept", note: "build" },
			{ amount: 1, name: "kept", note: "build" },
			{ amount: 2, name: "kept", note: "build" },
			{ amount: 2, name: "kept", note: "build" },
			{ amount: 9, name: "hidden", note: "build" },
			{ amount: 1, name: "kept", note: "deploy" },
			{ amount: 1, name: "kept", note: null },
		]);

		yield* outcomes([
			[
				"the highest two of each note",
				() =>
					lines.latestPerGroup({
						limit: 2,
						orderBy: [
							{ direction: "desc", field: "amount" },
							{ direction: "desc", field: "id" },
						],
						partitionBy: ["note"],
						where: { name: "kept" },
					}),
				[
					{ amount: 2, id: 4, note: "build" },
					{ amount: 2, id: 3, note: "build" },
					{ amount: 1, id: 6, note: "deploy" },
					{ amount: 1, id: 7, note: null },
				],
			],
		]);
	},
);

const newest = { orderBy: [{ direction: "desc", field: "id" }], partitionBy: ["repository", "workflow"] } as const;

queries.it(
	"the newest completed runs of each named repository and workflow are read without walking through the older ones",
	[indexedRuns],
	function* ({ runs: { latestPerGroup }, sql, statements }) {
		const completed = { repository: { in: [3, 1, 3] }, status: "completed", workflow: { in: [null, "build"] } };

		yield* outcomes([
			[
				"newest runs",
				() => Effect.map(latestPerGroup({ ...newest, limit: 2, where: completed }), (rows) => rows.map(({ id, workflow }) => [workflow, id])),
				[
					["build", 1000],
					["build", 998],
					[null, 3000],
					[null, 2998],
					["build", 7000],
					["build", 6998],
					[null, 9000],
					[null, 8998],
				],
			],
			["plan", () => Effect.flatMap(statements(), (sent) => queryPlan(sql, sent)), { rowsRead: 8, scans: ["Index Scan"] }],
			["of no repository", () => latestPerGroup({ ...newest, limit: 2, where: { repository: { in: [] } } }), []],
		]);
	},
);

queries.it("with only the repository named, each of its workflows still gives its newest run", [indexedRuns], function* ({ runs }) {
	yield* outcomes([
		[
			"newest runs",
			() => runs.latestPerGroup({ ...newest, limit: 1, where: { repository: 1 } }),
			[
				{ id: 1000, workflow: "build" },
				{ id: 2000, workflow: "deploy" },
				{ id: 3000, workflow: null },
			],
		],
	]);
});
