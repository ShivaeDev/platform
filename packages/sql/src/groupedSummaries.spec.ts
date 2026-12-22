import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { queries, queryTables, testResults } from "#test/queries.ts";

queries.it(
	"a summary counts the rows of each group and gives its smallest and largest value",
	[queryTables("results"), testResults()],
	function* ({ aggregateResults }) {
		yield* outcomes([
			[
				"every file",
				() =>
					aggregateResults({
						aggregates: { first: { min: "project" }, heaviest: { max: "weight" }, tests: { count: "*" }, weighed: { count: "weight" } },
						groupBy: ["file"],
						orderBy: [{ direction: "asc", field: "file" }],
					}),
				[
					{ file: "a.test.ts", first: "api", heaviest: "decimal 9007199254740993.125", tests: 3, weighed: 2 },
					{ file: "b.test.ts", first: "web", heaviest: "decimal 0.25", tests: 1, weighed: 1 },
					{ file: "c.test.ts", first: "api", heaviest: null, tests: 1, weighed: 0 },
				],
			],
			[
				"the two slowest files",
				() =>
					aggregateResults({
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
		]);
	},
);
