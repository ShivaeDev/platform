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

const DROPPED = "quality: removed 1 entry and lowered 0 entries in quality-baseline.jsonl.\n";
const CARRIED = "quality: removed 0 entries, lowered 0 entries and carried 1 entry to moved files in quality-baseline.jsonl.\n";

repositoryStory.it(
	"when Git cannot tell where a branch left the default branch, pruning follows no moves and names the command that repairs it",
	[
		qualityInstalled(),
		repositoryHas(
			statements("src/old.ts", 153),
			{ content: "{}\n", path: "biome.json" },
			{ content: "export default {};\n", path: "quality.config.ts" },
			{ content: lineDebt("src/old.ts", 3), path: "quality-baseline.jsonl" },
		),
		committed(),
	],
	function* ({ commits, git, runs }) {
		yield* git("switch", "--quiet", "--create", "work");
		yield* git("mv", "src/old.ts", "src/new.ts");
		yield* commits("Move");
		yield* git("switch", "--quiet", "main");
		yield* git("branch", "--move", "trunk");
		yield* git("clone", "--quiet", "--no-local", "--depth=1", "--no-single-branch", "--branch=work", ".", "clone");
		const pruneClone = ["baseline", "prune", "--config", "clone/quality.config.ts"];

		yield* outcomes([
			[
				"a shallow clone",
				() => runs(...pruneClone),
				{
					outcome: "passed",
					stderr: "quality: moved files are not followed: cannot find the merge base with the default branch. Run `git fetch --unshallow`.\n",
					stdout: DROPPED,
				},
			],
		]);

		yield* git("-C", "clone", "checkout", "--quiet", "--", "quality-baseline.jsonl");
		yield* git("-C", "clone", "fetch", "--quiet", "--unshallow");
		yield* outcomes([["the whole history", () => runs(...pruneClone), { outcome: "passed", stderr: "", stdout: CARRIED }]]);

		yield* git("-C", "clone", "checkout", "--quiet", "--", "quality-baseline.jsonl");
		yield* git("-C", "clone", "remote", "rename", "origin", "upstream");
		yield* outcomes([
			[
				"no default branch",
				() => runs(...pruneClone),
				{
					outcome: "passed",
					stderr: "quality: moved files are not followed: cannot find the default branch. Run `git remote set-head origin --auto`.\n",
					stdout: DROPPED,
				},
			],
		]);
	},
	CLI_TIMEOUT,
);
