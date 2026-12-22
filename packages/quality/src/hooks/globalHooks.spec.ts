import { join } from "node:path";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { checkoutStory } from "#test/checkoutStory.ts";
import { globalHooks, hooksPath, pushDestination } from "#test/globalHooks.ts";
import { hookInstalled, projectIn, stages } from "#test/linkedWorktree.ts";
import { CLI_TIMEOUT } from "#testing/adapters/cli.ts";
import { withMatchers } from "#testing/assertThat.ts";

const UNFORMATTED = { content: "export function full(): number {\nreturn 1;\n}\n", path: "src/full.ts" };

checkoutStory.it(
	"the author's own global pre-commit hook stops a commit that Quality accepts, and Quality checks it once even when that hook starts the repository's hook",
	[globalHooks([{ exit: 7, name: "pre-commit", starts: "the repository's own hook" }])],
	function* ({ commitOutcome, commits, globalHookLog, qualityChecks, runs }) {
		yield* runs("hooks", "install");

		yield* commits("Guarded");

		yield* outcomes([
			["commit", () => commitOutcome(), "rejected"],
			["global hooks", () => globalHookLog(), ["pre-commit"]],
			["Quality's checks", () => qualityChecks(), ["quality: checking the 0 staged files with Biome."]],
		]);
	},
	CLI_TIMEOUT,
);

checkoutStory.it(
	"Quality stops a commit that the author's global pre-commit hook accepts, with a global path relative to the repository",
	[projectIn("app"), stages(UNFORMATTED), globalHooks([{ name: "pre-commit" }], ".global-hooks")],
	function* ({ commitErrors, commitOutcome, commits, globalHookLog, runs }) {
		yield* runs("hooks", "install");

		yield* commits("Unformatted");

		yield* withMatchers((expect) =>
			outcomes([
				["commit", () => commitOutcome(), "rejected"],
				["finding", () => commitErrors(), expect.stringContaining("src/full.ts  Is not formatted.")],
				["global hooks", () => globalHookLog(), ["pre-commit"]],
			]),
		);
	},
	CLI_TIMEOUT,
);

checkoutStory.it(
	"an author who sets up global hooks after Quality hears that the repository hides them; installing again runs each executable one with its arguments and input, and its failure counts",
	[
		pushDestination(),
		hookInstalled(),
		globalHooks([
			{ executable: false, exit: 7, name: "pre-commit" },
			{ name: "commit-msg", reads: "message" },
			{ exit: 7, name: "pre-push", reads: "stdin" },
		]),
	],
	function* ({ commitOutcome, commits, folder, globalHookLog, outcome, pushes, runs, stderr, stdout }) {
		yield* runs("hooks", "status");
		yield* outcomes([
			["status", () => outcome(), "rejected"],
			[
				"explanation",
				() => stderr(),
				"quality: the repository-local core.hooksPath hides global hooks other than pre-commit.\nhelp: run `quality hooks install` to keep all global hooks running.\n",
			],
		]);

		yield* runs("hooks", "install");
		yield* commits("Checked");

		const remote = join(yield* folder(), ".home of the author/remote.git");
		yield* withMatchers((expect) =>
			outcomes([
				["install", () => stdout(), expect.stringContaining("quality: no executable global pre-commit hook to chain.")],
				["commit", () => commitOutcome(), "committed"],
				["push", () => pushes(), "rejected"],
				[
					"global hooks",
					() => globalHookLog(),
					[
						"commit-msg",
						".git/COMMIT_EDITMSG",
						"Checked",
						"pre-push",
						"origin",
						remote,
						expect.stringMatching(/^HEAD [a-f0-9]{40} refs\/heads\/main 0{40}$/u),
					],
				],
			]),
		);
	},
	CLI_TIMEOUT,
);

checkoutStory.it(
	"after quality hooks uninstall the author's global hooks run as before, without Quality",
	[globalHooks([{ name: "pre-commit" }, { name: "commit-msg" }])],
	function* ({ commitOutcome, commits, folder, globalHookLog, outcome, qualityChecks, runs, stdout }) {
		yield* runs("hooks", "install");
		yield* runs("hooks", "status");
		const root = yield* folder();
		yield* outcomes([
			["status", () => outcome(), "passed"],
			[
				"report",
				() => stdout(),
				`quality: git runs Quality's pre-commit hook at ${root}/.git/hooks/quality/pre-commit.\nquality: chaining global pre-commit hook at ${root}/.home of the author/hooks/pre-commit.\n`,
			],
		]);

		yield* runs("hooks", "uninstall");
		yield* commits("Unchecked");

		yield* outcomes([
			["commit", () => commitOutcome(), "committed"],
			["global hooks", () => globalHookLog(), ["pre-commit", "commit-msg", ".git/COMMIT_EDITMSG"]],
			["Quality's checks", () => qualityChecks(), []],
		]);
	},
	CLI_TIMEOUT,
);

checkoutStory.it(
	"in a repository that another hook manager took over, quality hooks status says that Quality no longer runs and uninstall keeps the manager's path",
	[hookInstalled(), hooksPath(".husky")],
	function* ({ folder, localHooksPath, outcome, runs, stderr }) {
		yield* runs("hooks", "status");
		const root = yield* folder();
		yield* outcomes([
			["status", () => outcome(), "rejected"],
			[
				"explanation",
				() => stderr(),
				`quality: the effective hooks path ${root}/.husky does not run Quality's pre-commit hook.\nhelp: run \`quality hooks install\` to check commits.\n`,
			],
		]);

		yield* runs("hooks", "uninstall");

		yield* outcomes([
			["exit", () => outcome(), "passed"],
			["hooks path", () => localHooksPath(), ".husky"],
		]);
	},
	CLI_TIMEOUT,
);
