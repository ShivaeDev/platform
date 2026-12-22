import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { lineDebt } from "#test/debt.ts";
import { qualityInstalled, repositoryHas, repositoryStory } from "#test/repositoryStory.ts";
import { CLI_TIMEOUT } from "#testing/adapters/cli.ts";
import { withMatchers } from "#testing/assertThat.ts";

const THROWING_RULE = `import { defineRule } from "@shivaedev/quality/rule.ts";
export default { local: [defineRule({ check: function crashRule() { throw new Error("policy crashed"); }, description: "Throws.", id: "local/crash" })] };
`;

repositoryStory.it(
	"a command that cannot run prints no report and says what to repair",
	[
		qualityInstalled(),
		repositoryHas(
			{ content: "export default {", path: "syntax/quality.config.ts" },
			{ content: 'export default { rules: { "structure/max-line": "error" } };\n', path: "unknown-rule/quality.config.ts" },
			{ content: 'export default { sources: ["srcc"] };\n', path: "unknown-source/quality.config.ts" },
			{ content: THROWING_RULE, path: "throwing-rule/quality.config.ts" },
			{ content: "export default {};\n", path: "baseline/quality.config.ts" },
			{ content: "[]", path: "baseline/quality-baseline.jsonl" },
			{ content: "export default {};\n", path: "shards/quality.config.ts" },
			{ content: lineDebt("packages/alpha/src/a.ts", 3), path: "shards/quality-baseline.jsonl" },
		),
	],
	function* ({ runs }) {
		// Quality takes the folder of the chosen config as the repository root, so each folder is a repository of its own.
		function lint(name: string) {
			return () => runs("lint", "--config", `${name}/quality.config.ts`);
		}
		yield* withMatchers((expect) => {
			function refusal(reason: RegExp) {
				return { outcome: "invalid" as const, stderr: expect.stringMatching(reason), stdout: "" };
			}
			return outcomes([
				["a config that does not parse", lint("syntax"), refusal(/cannot load/u)],
				["a config that is not there", lint("missing"), refusal(/Check the --config path/u)],
				["an unknown rule", lint("unknown-rule"), refusal(/rules\.structure\/max-line: no built-in or local rule has this id/u)],
				["a source that does not exist", lint("unknown-source"), refusal(/source "srcc" does not exist/u)],
				["a baseline that is not JSON Lines", lint("baseline"), refusal(/quality-baseline\.jsonl is invalid/u)],
				[
					"a package's debt outside its own baseline",
					lint("shards"),
					refusal(/packages\/alpha\/src\/a\.ts belongs in packages\/alpha\/quality-baseline\.jsonl/u),
				],
				[
					"debt of an unknown rule",
					() => runs("baseline", "write", "--rule", "local/typo"),
					refusal(/baseline write refused:\n {2}- local\/typo: no built-in or local rule has this id\./u),
				],
				[
					"a local rule that throws",
					lint("throwing-rule"),
					refusal(/quality: internal error[\s\S]*rule local\/crash failed: policy crashed[\s\S]*at .*crashRule.*quality\.config\.ts:\d+:\d+/u),
				],
				["an unknown option", () => runs("lint", "--warnings", "all"), refusal(/Unknown option '--warnings'[\s\S]*Usage:\n {2}quality lint/u)],
				[
					"a lint of a rule that does not exist",
					() => runs("lint", "--rule", "local/typo"),
					refusal(/local\/typo: no built-in or local rule has this id/u),
				],
				[
					"a fix that changes the order of evaluation",
					() => runs("fix", "--rule", "tests/grouped-outcomes"),
					refusal(/No safe mechanical fix for tests\/grouped-outcomes\. .*by hand to review that change in evaluation and failure order\./u),
				],
				[
					"a rule without a fix",
					() => runs("fix", "--rule", "react/jsx-conditionals"),
					refusal(/No safe mechanical fix for react\/jsx-conditionals\. Repair its findings by hand\./u),
				],
				["a hook outside Git", () => runs("hooks", "install"), refusal(/is not in a git work tree.*\nhelp: .*run `git init` first\./u)],
			]);
		});
	},
	CLI_TIMEOUT,
);
