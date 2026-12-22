import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { committed, qualityInstalled, repositoryHas, repositoryStory } from "#test/repositoryStory.ts";
import { CLI_TIMEOUT } from "#testing/adapters/cli.ts";
import { withMatchers } from "#testing/assertThat.ts";

const AWAIT = "await Promise.resolve();\n";
const TYPED = 'import { fail } from "./fail.ts";\n\nexport function stop() {\n\treturn fail();\n}\n';
const OLDER_FORMAT =
	'{"path":"src/fail.ts","rule":"effect/boundary","count":1}\n{"path":"src/over.ts","rule":"effect/boundary","count":1}\n{"path":"src/work.ts","rule":"effect/boundary","count":2}\n';

repositoryStory.it(
	"an entry records how many of its findings need types, so a fast lint sees a syntax finding take the place of a typed one",
	[
		qualityInstalled(),
		repositoryHas(
			{ content: 'export function fail(): never {\n\tthrow new Error("failed");\n}\n', path: "src/fail.ts" },
			{ content: AWAIT + AWAIT, path: "src/over.ts" },
			{ content: `${TYPED}\n${AWAIT}`, path: "src/work.ts" },
			{ content: OLDER_FORMAT, path: "quality-baseline.jsonl" },
		),
		committed(),
	],
	function* ({ reads, runs, writes }) {
		yield* runs("baseline", "prune");
		yield* outcomes([
			[
				"the pruned entries, but for the file that outgrew its own",
				() => reads("quality-baseline.jsonl"),
				'{"path":"src/fail.ts","rule":"effect/boundary","count":1,"deep":0}\n{"path":"src/over.ts","rule":"effect/boundary","count":1}\n{"path":"src/work.ts","rule":"effect/boundary","count":2,"deep":1}\n',
			],
		]);

		yield* writes({ content: AWAIT + AWAIT, path: "src/work.ts" });
		yield* withMatchers((expect) =>
			outcomes([
				[
					"fast lint",
					() => runs("lint", "--fast"),
					expect.objectContaining({
						outcome: "rejected",
						stdout: expect.stringContaining("src/work.ts is over its baseline: 2 against 1 baselined for its fast half."),
					}),
				],
			]),
		);

		yield* writes({ content: `${TYPED}\nexport function halt() {\n\treturn fail();\n}\n\n${AWAIT}`, path: "src/work.ts" });
		yield* withMatchers((expect) =>
			outcomes([
				[
					"tighten",
					() => runs("baseline", "tighten"),
					expect.objectContaining({
						outcome: "passed",
						stdout: expect.stringContaining(
							"quality: effect/boundary's typed half reports 1 finding more in src/work.ts than its entry allows; CI will report it.",
						),
					}),
				],
			]),
		);
	},
	CLI_TIMEOUT,
);
