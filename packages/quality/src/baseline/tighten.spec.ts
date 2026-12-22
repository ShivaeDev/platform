import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { lineDebt, statements } from "#test/debt.ts";
import { committed, qualityInstalled, repositoryHas, repositoryStory } from "#test/repositoryStory.ts";
import { CLI_TIMEOUT } from "#testing/adapters/cli.ts";

const ALPHA = "packages/alpha/quality-baseline.jsonl";
const HAND_WRITTEN = '{ "path": "src/kept.ts", "rule": "structure/max-lines", "count": 9 }\n';

repositoryStory.it(
	"tightening lowers the debt of staged files, then of every changed file, and leaves all other entries byte for byte",
	[
		qualityInstalled(),
		repositoryHas(
			statements("packages/alpha/src/deleted.ts", 151),
			statements("packages/alpha/src/fixed.ts", 151),
			statements("packages/alpha/src/shrunk.ts", 153),
			statements("packages/beta/src/moved.ts", 152),
			statements("src/kept.ts", 151),
			{
				content: ["deleted", "fixed", "shrunk"].map((name) => lineDebt(`packages/alpha/src/${name}.ts`, name === "shrunk" ? 3 : 1)).join(""),
				path: ALPHA,
			},
			{ content: lineDebt("packages/beta/src/moved.ts", 2), path: "packages/beta/quality-baseline.jsonl" },
			{ content: HAND_WRITTEN, path: "quality-baseline.jsonl" },
		),
		committed(),
	],
	function* ({ git, reads, runs, writes }) {
		yield* writes(statements("packages/alpha/src/fixed.ts", 1), statements("packages/alpha/src/shrunk.ts", 152));
		yield* git("add", "packages/alpha/src/fixed.ts");
		yield* git("rm", "--quiet", "packages/alpha/src/deleted.ts");
		yield* writes(statements("packages/gamma/src/index.ts", 1));
		yield* git("mv", "packages/beta/src/moved.ts", "packages/gamma/src/moved.ts");

		yield* outcomes([
			[
				"tighten --staged",
				() => runs("baseline", "tighten", "--staged"),
				{
					outcome: "passed",
					stderr: "",
					stdout: "quality: removed 2 entries, lowered 0 entries and carried 1 entry to moved files in quality-baseline.jsonl.\n",
				},
			],
			["alpha after the staged files", () => reads(ALPHA), lineDebt("packages/alpha/src/shrunk.ts", 3)],
			["beta, which the moved file left", () => reads("packages/beta/quality-baseline.jsonl"), undefined],
			["gamma, which it joined", () => reads("packages/gamma/quality-baseline.jsonl"), lineDebt("packages/gamma/src/moved.ts", 2)],
			[
				"tighten",
				() => runs("baseline", "tighten"),
				{ outcome: "passed", stderr: "", stdout: "quality: removed 0 entries and lowered 1 entry in quality-baseline.jsonl.\n" },
			],
			["alpha after every changed file", () => reads(ALPHA), lineDebt("packages/alpha/src/shrunk.ts", 2)],
			[
				"tighten again",
				() => runs("baseline", "tighten"),
				{ outcome: "passed", stderr: "", stdout: "quality: quality-baseline.jsonl is current.\n" },
			],
			["the entry of an unchanged file", () => reads("quality-baseline.jsonl"), HAND_WRITTEN],
		]);
	},
	CLI_TIMEOUT,
);
