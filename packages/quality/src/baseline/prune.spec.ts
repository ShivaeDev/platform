import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { lineDebt, statements } from "#test/debt.ts";
import { committed, qualityInstalled, repositoryHas, repositoryStory } from "#test/repositoryStory.ts";
import { CLI_TIMEOUT } from "#testing/adapters/cli.ts";

repositoryStory.it(
	"pruning removes repaired debt, lowers what shrank and carries the debt of a file moved since the branch left main",
	[
		qualityInstalled(),
		repositoryHas(
			statements("src/fixed.ts", 151),
			statements("src/old.ts", 153),
			statements("src/shrunk.ts", 153),
			statements("packages/beta/src/fixed.ts", 151),
			{
				content: `${lineDebt("src/fixed.ts", 1)}${lineDebt("src/old.ts", 3)}${lineDebt("src/shrunk.ts", 3)}`,
				path: "quality-baseline.jsonl",
			},
			{ content: lineDebt("packages/beta/src/fixed.ts", 1), path: "packages/beta/quality-baseline.jsonl" },
		),
		committed(),
	],
	function* ({ commits, git, reads, runs, writes }) {
		yield* git("update-ref", "refs/remotes/origin/main", "HEAD");
		yield* git("mv", "src/old.ts", "src/new.ts");
		yield* commits("Move");
		yield* writes(statements("src/fixed.ts", 1), statements("src/shrunk.ts", 152), statements("packages/beta/src/fixed.ts", 1));

		yield* outcomes([
			[
				"prune",
				() => runs("baseline", "prune"),
				{
					outcome: "passed",
					stderr: "",
					stdout: "quality: removed 2 entries, lowered 1 entry and carried 1 entry to moved files in quality-baseline.jsonl.\n",
				},
			],
			["debt outside packages", () => reads("quality-baseline.jsonl"), lineDebt("src/new.ts", 3) + lineDebt("src/shrunk.ts", 2)],
			["debt of beta", () => reads("packages/beta/quality-baseline.jsonl"), undefined],
		]);
	},
	CLI_TIMEOUT,
);
