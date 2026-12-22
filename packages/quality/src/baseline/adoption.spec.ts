import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { lineDebt, statements } from "#test/debt.ts";
import { qualityInstalled, repositoryHas, repositoryStory } from "#test/repositoryStory.ts";
import { CLI_TIMEOUT } from "#testing/adapters/cli.ts";
import { withMatchers } from "#testing/assertThat.ts";

const WRITTEN = `quality: recorded 4 entries in quality-baseline.jsonl, replacing 1 entry.
First, fix every finding you can fix instead of recording it. Run \`quality baseline tighten\` after repairs.
Then, for rules new since the previous baseline, review each recorded case and judge whether the rule reads the code correctly. Report any misread to Platform with the file, lines and what Quality would need instead of leaving it as debt.
Recorded findings by rule:
  comments/no-todo: 1 finding (new since previous baseline)
  structure/max-lines: 6 findings
`;
const GROWN = /src\/longer\.ts is over its baseline: 4 against 3 baselined\.[\s\S]*carry their existing debt with `quality baseline prune`\./u;
const LOOSE =
	/note quality-baseline\.jsonl: 2 stale entries[\s\S]*src\/long\.ts has no violations left\.[\s\S]*src\/longer\.ts allows more than is left: 2 against 3 baselined\./u;

repositoryStory.it(
	"a repository without a config records its findings as debt, and from then on lint rejects only a file that got worse",
	[
		qualityInstalled(),
		repositoryHas(
			{ content: "// TODO\nexport function value(): number {\n\treturn 1;\n}\n", path: "src/value.ts" },
			statements("src/long.ts", 151),
			statements("src/longer.ts", 153),
			statements("packages/alpha/src/long.ts", 152),
			{ content: lineDebt("src/long.ts", 9), path: "quality-baseline.jsonl" },
		),
	],
	function* ({ reads, runs, spawns, writes }) {
		yield* withMatchers((expect) =>
			outcomes([
				[
					"quality without a command",
					() => spawns(),
					{ outcome: "rejected", stderr: "", stdout: expect.stringContaining("error comments/no-todo (1)") },
				],
				["write", () => runs("baseline", "write"), { outcome: "passed", stderr: "", stdout: WRITTEN }],
				[
					"debt outside packages",
					() => reads("quality-baseline.jsonl"),
					`${lineDebt("src/long.ts", 1)}${lineDebt("src/longer.ts", 3)}{"path":"src/value.ts","rule":"comments/no-todo","count":1}\n`,
				],
				["debt of alpha", () => reads("packages/alpha/quality-baseline.jsonl"), lineDebt("packages/alpha/src/long.ts", 2)],
				[
					"lint of recorded debt",
					() => runs("lint"),
					expect.objectContaining({ outcome: "passed", stdout: expect.stringContaining("; 4 baselined violations not shown.") }),
				],
			]),
		);

		yield* writes(statements("src/longer.ts", 154));
		yield* withMatchers((expect) =>
			outcomes([
				["lint of a grown file", () => runs("lint"), expect.objectContaining({ outcome: "rejected", stdout: expect.stringMatching(GROWN) })],
			]),
		);

		yield* writes(statements("src/long.ts", 1), statements("src/longer.ts", 152));
		yield* withMatchers((expect) =>
			outcomes([
				["lint of repaired files", () => runs("lint"), expect.objectContaining({ outcome: "passed", stdout: expect.stringMatching(LOOSE) })],
			]),
		);
	},
	CLI_TIMEOUT,
);

const EARLIER = '{"path":"src/work.ts","rule":"effect/boundary","count":5}\n';

repositoryStory.it(
	"writing named rules records their findings and leaves the debt of every other rule as it was",
	[
		qualityInstalled(),
		repositoryHas(
			{ content: `await Promise.resolve();\n${"\t".repeat(8)}String(1);\n`, path: "src/work.ts" },
			{ content: "await Promise.resolve();\n", path: "src/other.ts" },
			{ content: EARLIER, path: "quality-baseline.jsonl" },
		),
	],
	function* ({ outcome, reads, runs }) {
		yield* runs("baseline", "write", "--rule", "biome", "--rule", "nesting/max-depth");

		yield* outcomes([
			["write", () => outcome(), "passed"],
			[
				"debt",
				() => reads("quality-baseline.jsonl"),
				`{"path":"src/work.ts","rule":"biome/format","count":1,"deep":0}\n${EARLIER}{"path":"src/work.ts","rule":"nesting/max-depth","count":1}\n`,
			],
		]);
	},
	CLI_TIMEOUT,
);
