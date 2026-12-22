import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { checkoutStory } from "#test/checkoutStory.ts";
import { huskyRuns, stopsTracking } from "#test/hookManager.ts";
import { linkedWorktree } from "#test/linkedWorktree.ts";
import { CLI_TIMEOUT } from "#testing/adapters/cli.ts";
import { withMatchers } from "#testing/assertThat.ts";

const GITIGNORE = { content: "node_modules/\ndist/\n", path: ".gitignore" };
const BUILD_OUTPUT = {
	content: "export const first = 1;\nexport const second = 2;\nexport const third = 3;\nexport const fourth = 4;\n",
	path: "src/dist/out.js",
};
const DEBT = { content: `{"path":"${BUILD_OUTPUT.path}","rule":"structure/max-lines","count":1}\n`, path: "quality-baseline.jsonl" };

checkoutStory.it(
	"in a linked worktree, Quality's commands in a husky hook leave out the build output that Git ignores, as they do from a shell",
	[
		linkedWorktree("feature"),
		stopsTracking("feature", { debt: DEBT, file: BUILD_OUTPUT, gitignore: GITIGNORE }),
		huskyRuns("quality baseline tighten --staged", "git add quality-baseline.jsonl", "quality lint"),
	],
	function* ({ commitErrors, commitOutcome, commitsIn, readsIn }) {
		yield* commitsIn("feature", "Build output leaves Git");

		yield* withMatchers((expect) =>
			outcomes([
				["commit", () => commitOutcome(), "committed"],
				["tighten", () => commitErrors(), expect.stringContaining("quality: removed 1 entry")],
				["lint", () => commitErrors(), expect.not.stringContaining(BUILD_OUTPUT.path)],
				["baseline", () => readsIn("feature", DEBT.path), undefined],
			]),
		);
	},
	CLI_TIMEOUT,
);
