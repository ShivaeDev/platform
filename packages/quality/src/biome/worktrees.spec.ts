import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { checkoutStory } from "#test/checkoutStory.ts";
import { linkedWorktree, withoutConfig } from "#test/linkedWorktree.ts";
import { CLI_TIMEOUT } from "#testing/adapters/cli.ts";
import { withMatchers } from "#testing/assertThat.ts";

const MESSY = {
	content: 'import { join } from "node:path";\nimport { readFile } from "node:fs/promises";\n\nexport const total   =  [join, readFile].length\n',
	path: "src/total.ts",
};
const FIXED = 'import { readFile } from "node:fs/promises";\nimport { join } from "node:path";\n\nexport const total = [join, readFile].length;\n';
const IGNORING_EVERY_FILE = {
	content: '{ "extends": ["@shivaedev/quality/biome/preset.json"], "files": { "includes": ["**", "!**"] } }\n',
	path: "biome.json",
};

checkoutStory.it(
	"a linked worktree under .worktrees is checked and fixed from inside it, and never from the primary checkout",
	[withoutConfig(), linkedWorktree("feature", { files: [MESSY] })],
	function* ({ readsIn, runs, runsIn, writesIn }) {
		yield* withMatchers((expect) =>
			outcomes([
				["lint in the primary checkout", () => runs("lint"), expect.objectContaining({ outcome: "passed" })],
				["fix in the primary checkout", () => runs("fix"), expect.objectContaining({ outcome: "passed" })],
				["file in the worktree after that", () => readsIn("feature", MESSY.path), MESSY.content],
				[
					"lint in the worktree",
					() => runsIn("feature", "lint"),
					expect.objectContaining({
						outcome: "rejected",
						stdout: expect.stringMatching(/organizeImports \(1\).*src\/total\.ts {2}Is not formatted\. Run `quality fix src\/total\.ts`\./su),
					}),
				],
				["fix in the worktree", () => runsIn("feature", "fix"), expect.objectContaining({ outcome: "passed" })],
				["file in the worktree after its own fix", () => readsIn("feature", MESSY.path), FIXED],
			]),
		);

		yield* writesIn("feature", IGNORING_EVERY_FILE);
		yield* withMatchers((expect) => {
			const noFiles = expect.objectContaining({
				outcome: "invalid",
				stderr: expect.stringMatching(/processed no files\..*Check files\.includes in biome\.json or biome\.jsonc so Quality has files to check\./su),
			});
			return outcomes([
				["lint when biome.json leaves out every file", () => runsIn("feature", "lint"), noFiles],
				["fix when biome.json leaves out every file", () => runsIn("feature", "fix"), noFiles],
			]);
		});
	},
	CLI_TIMEOUT,
);
