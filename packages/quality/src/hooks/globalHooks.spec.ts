import { join } from "node:path";
import { Effect } from "effect";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { checkoutStory } from "#test/checkoutStory.ts";
import { globalHooks, pushDestination } from "#test/globalHooks.ts";
import { hookInstalled } from "#test/linkedWorktree.ts";
import { CLI_TIMEOUT } from "#testing/adapters/cli.ts";
import { withMatchers } from "#testing/assertThat.ts";

checkoutStory.it(
	"an author's own global hooks run beside Quality's check once it is installed again, each can stop Git, and they stay when Quality is uninstalled",
	[
		pushDestination(),
		hookInstalled(),
		globalHooks([
			{ exit: 7, name: "pre-commit", starts: "the repository's own hook" },
			{ exit: 7, name: "pre-push", reads: "stdin" },
		]),
	],
	function* ({ commitOutcome, commits, folder, globalHookLog, outcome, pushes, qualityChecks, runs, stderr, stdout }) {
		const root = yield* folder();
		const home = join(root, ".home of the author");

		yield* runs("hooks", "status");
		yield* outcomes([
			["status before", () => outcome(), "rejected"],
			[
				"explanation",
				() => stderr(),
				"quality: the repository-local core.hooksPath hides global hooks other than pre-commit.\nhelp: run `quality hooks install` to keep all global hooks running.\n",
			],
		]);

		yield* runs("hooks", "install");
		yield* runs("hooks", "status");
		yield* outcomes([
			["status after", () => outcome(), "passed"],
			[
				"report",
				() => stdout(),
				`quality: git runs Quality's pre-commit hook at ${root}/.git/hooks/quality/pre-commit.\nquality: chaining global pre-commit hook at ${home}/hooks/pre-commit.\n`,
			],
		]);

		yield* commits("Guarded");
		yield* withMatchers((expect) =>
			outcomes([
				["commit", () => commitOutcome(), "rejected"],
				["Quality's checks", () => qualityChecks(), ["quality: checking the 0 staged files with Biome."]],
				["global hook", () => globalHookLog(), ["pre-commit"]],
				["push", () => pushes(), "rejected"],
				[
					"global hooks with the push",
					() => globalHookLog(),
					["pre-commit", "pre-push", "origin", join(home, "remote.git"), expect.stringMatching(/^HEAD [a-f0-9]{40} refs\/heads\/main 0{40}$/u)],
				],
			]),
		);

		yield* runs("hooks", "uninstall");
		yield* commits("Guarded without Quality");
		const log = yield* globalHookLog();
		yield* outcomes([
			["commit without Quality", () => commitOutcome(), "rejected"],
			["Quality's checks", () => qualityChecks(), []],
			["global hooks", () => Effect.succeed(log.slice(5)), ["pre-commit"]],
		]);
	},
	CLI_TIMEOUT,
);
