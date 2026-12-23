import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { qualityInstalled, repositoryHas, repositoryStory } from "#test/repositoryStory.ts";
import { CLI_TIMEOUT } from "#testing/adapters/cli.ts";
import { withMatchers } from "#testing/assertThat.ts";

const WRONG_SHAPE = `export default {
	exceptions: [{ files: ["src/value.ts"], rules: ["comments/no-jsdoc"] }],
	local: [{ check: () => [], id: "local/x" }],
	nonEffectFolders: ["src/simulation/", "../simulation", "/simulation", "src/**", "."],
	registry: "quality/registry.json",
	rules: { "comments/no-jsdoc": { level: "warn" }, "structure/max-lines": "off" },
	sourcez: [],
};
`;

const WRONG_RULES = `import { defineRule } from "@shivaedev/quality/rule.ts";
const check = () => [];
const todo = defineRule({ check, description: "Resolve TODOs.", id: "local/no-todo" });
const copy = defineRule({ check, description: "Shadows a built-in rule.", id: "comments/no-todo" });
const validate = () => { throw new Error("schema exploded"); };
const throwing = defineRule({ check, description: "Its schema throws.", id: "local/throwing", options: { "~standard": { validate, vendor: "test", version: 1 } } });
const owned = [{ glob: "src/value.ts", reason: "This module owns the job." }];
export default {
	local: [todo, todo, copy, throwing],
	rules: {
		"boundaries/auth-sql": { options: { owners: owned } },
		"files/folder-names": { options: { content: [{ glob: "src/" }] } },
		"files/other-names": { options: { content: [{ glob: "src/", reason: " " }], toolOwned: owned } },
		"structure/max-lines": { options: { source: "many" } },
	},
};
`;

const STALE_GLOB = `const suites = [{ glob: "src/", reason: "These are suites." }, { glob: "gone/", reason: "These were suites." }];
export default { rules: { "tests/follow": { options: { suites } } }, sources: ["src"] };
`;

const STOCK = { glob: "src/button.tsx", reason: "The registry owns this file." };

repositoryStory.it(
	"a config with mistakes stops the lint, which names every mistake it can find at once",
	[
		qualityInstalled(),
		repositoryHas(
			{ content: "export const config = {};\n", path: "no-default/quality.config.ts" },
			{ content: WRONG_SHAPE, path: "shape/quality.config.ts" },
			{ content: WRONG_RULES, path: "rules/quality.config.ts" },
			{ content: STALE_GLOB, path: "stale-glob/quality.config.ts" },
			{ content: "export const value = 1;\n", path: "stale-glob/src/value.ts" },
			{
				content: JSON.stringify({ name: "registry-app", quality: { toolOwned: [{ ...STOCK, reason: "" }] } }),
				path: "unexplained-stock/package.json",
			},
			{ content: "export default {};\n", path: "unexplained-stock/quality.config.ts" },
			{ content: JSON.stringify({ name: "registry-app", quality: { toolOwned: [STOCK] } }), path: "missing-stock/package.json" },
			{ content: "export default {};\n", path: "missing-stock/quality.config.ts" },
		),
	],
	function* ({ runs }) {
		// Quality takes the folder of the chosen config as the repository root, so each folder is a repository of its own.
		function lint(name: string) {
			return () => runs("lint", "--config", `${name}/quality.config.ts`);
		}
		yield* withMatchers((expect) => {
			function refusal(...problems: readonly string[]) {
				return { outcome: "invalid" as const, stderr: expect.stringContaining(problems.join("\n")), stdout: "" };
			}
			const folder = "Name an explicit repository-relative folder, without parent traversal or glob patterns.";
			return outcomes([
				["no default export", lint("no-default"), refusal("quality.config.ts has no default export. Export defineConfig({ ... }) as the default.")],
				[
					"settings of the wrong shape",
					lint("shape"),
					refusal(
						"quality.config.ts is invalid:",
						"  - registry: Expected no excess property",
						"  - sourcez: Expected no excess property",
						"  - exceptions.0.reason: Missing key",
						"  - local.0: Expected a rule made with defineRule",
						`  - nonEffectFolders.1: ${folder}`,
						`  - nonEffectFolders.2: ${folder}`,
						`  - nonEffectFolders.3: ${folder}`,
						`  - nonEffectFolders.4: ${folder}`,
						"  - rules.comments/no-jsdoc.level: Expected no excess property",
						"  - rules.structure/max-lines: Expected",
					),
				],
				[
					"rules set up wrongly",
					lint("rules"),
					refusal(
						"quality.config.ts is invalid:",
						'  - local: rule id "local/no-todo" is already defined',
						'  - local: rule id "comments/no-todo" is already defined',
						"  - rules.structure/max-lines.options: source: Expected number",
						"  - rules.files/folder-names.options: content.0.reason: Missing key",
						"  - rules.files/other-names.options: toolOwned: Expected no excess property",
						"  - rules.files/other-names.options: content.0.reason: Expected a reason for this glob",
						"  - rules.boundaries/auth-sql.options: this rule takes no options",
						"  - rules.local/throwing.options: validation threw: schema exploded",
					),
				],
				["a glob that matches no file", lint("stale-glob"), refusal('suites.1.glob: "gone/" matches no current file. Remove the stale glob.')],
				["stock files without a reason", lint("unexplained-stock"), refusal("a reason for this glob")],
				["stock files that are gone", lint("missing-stock"), refusal('toolOwned.0.glob: "src/button.tsx" matches no current file.')],
			]);
		});
	},
	CLI_TIMEOUT,
);
