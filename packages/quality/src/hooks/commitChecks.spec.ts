import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { checkoutStory } from "#test/checkoutStory.ts";
import { hookInstalled, linkedWorktree, noPackageManifest, projectHas, projectIn, stages, withoutConfig } from "#test/linkedWorktree.ts";
import { CLI_TIMEOUT } from "#testing/adapters/cli.ts";
import { withMatchers } from "#testing/assertThat.ts";

const UNFORMATTED = { content: "export function full(): number {\nreturn 1;\n}\n", path: "src/full.ts" };
const PROJECT_RULE = { content: '{ "linter": { "rules": { "nursery": { "noFloatingPromises": "error" } } } }\n', path: "biome.json" };
const FLOATING_PROMISE = {
	content: "export async function load(): Promise<void> {\n\tawait Promise.resolve();\n}\n\nexport function start(): void {\n\tload();\n}\n",
	path: "src/load.ts",
};
const NOT_FORMATTED = "src/full.ts  Is not formatted. Run `quality fix`.";
const VERDICT = "quality: pre-commit failed: Biome on the staged files.";

checkoutStory.it(
	"quality hooks pre-commit in a project without a package.json checks the staged files with Biome",
	[noPackageManifest(), stages(UNFORMATTED)],
	function* ({ outcome, runs, stderr, stdout }) {
		yield* runs("hooks", "pre-commit");

		yield* withMatchers((expect) =>
			outcomes([
				["exit", () => outcome(), "rejected"],
				["finding", () => stdout(), expect.stringContaining(NOT_FORMATTED)],
				["verdict", () => stderr(), expect.stringContaining(VERDICT)],
			]),
		);
	},
	CLI_TIMEOUT,
);

checkoutStory.it(
	"the pre-commit hook leaves the Biome rules that read the whole project to a full lint, so a commit does not wait for them",
	[projectHas(PROJECT_RULE), stages(FLOATING_PROMISE), hookInstalled()],
	function* ({ commitOutcome, commits, runs, stdout }) {
		yield* commits("Floating promise");
		yield* outcomes([["commit", () => commitOutcome(), "committed"]]);

		yield* runs("lint", "--full");
		yield* withMatchers((expect) => outcomes([["full lint", () => stdout(), expect.stringContaining("noFloatingPromises")]]));
	},
	CLI_TIMEOUT,
);

checkoutStory.it(
	"the pre-commit hook that quality hooks install wrote into a repository without a config checks the staged files with Biome on commit",
	[withoutConfig(), stages(UNFORMATTED), hookInstalled()],
	function* ({ commitErrors, commitOutcome, commits, history }) {
		yield* commits("Unformatted");

		yield* withMatchers((expect) =>
			outcomes([
				["commit", () => commitOutcome(), "rejected"],
				["finding", () => commitErrors(), expect.stringContaining(NOT_FORMATTED)],
				["history", () => history(), ["Base"]],
			]),
		);
	},
	CLI_TIMEOUT,
);

checkoutStory.it(
	"the pre-commit hook of a project below the repository root checks the project's staged files from the project's folder",
	[projectIn("app"), stages(UNFORMATTED), hookInstalled()],
	function* ({ commitErrors, commitOutcome, commits }) {
		yield* commits("Unformatted in app");

		yield* withMatchers((expect) =>
			outcomes([
				["commit", () => commitOutcome(), "rejected"],
				["finding", () => commitErrors(), expect.stringContaining(NOT_FORMATTED)],
				["verdict", () => commitErrors(), expect.stringContaining(VERDICT)],
			]),
		);
	},
	CLI_TIMEOUT,
);

checkoutStory.it(
	"the pre-commit hook rejects a commit in a linked worktree without its dependencies and says how to go on",
	[hookInstalled(), linkedWorktree("fresh", { dependencies: false })],
	function* ({ commitErrors, commitOutcome, commitsIn, folder }) {
		const fresh = yield* folder("fresh");

		yield* commitsIn("fresh", "Unchecked");

		yield* outcomes([
			["commit", () => commitOutcome(), "rejected"],
			[
				"error",
				() => commitErrors(),
				`quality: cannot check this commit: ${fresh}/node_modules/.bin/quality does not exist.\nhelp: install the dependencies of this worktree, then commit again.\n`,
			],
		]);
	},
	CLI_TIMEOUT,
);
