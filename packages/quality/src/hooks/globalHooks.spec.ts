import { join } from "node:path";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { checkoutStory } from "#test/checkoutStory.ts";
import { globalHooks, pushDestination } from "#test/globalHooks.ts";
import { hookInstalled } from "#test/linkedWorktree.ts";
import { CLI_TIMEOUT } from "#testing/adapters/cli.ts";
import { withMatchers } from "#testing/assertThat.ts";

checkoutStory.it(
	"an author's own global hooks run beside Quality's check once quality setup ran again, and each can stop Git",
	[
		pushDestination(),
		hookInstalled(),
		globalHooks([
			{ exit: 7, name: "pre-commit", starts: "the repository's own hook" },
			{ exit: 7, name: "pre-push", reads: "stdin" },
		]),
	],
	function* ({ commitOutcome, commits, folder, globalHookLog, pushes, qualityChecks, runs }) {
		const home = join(yield* folder(), ".home of the author");

		yield* runs("setup");
		yield* commits("Guarded");
		yield* withMatchers((expect) =>
			outcomes([
				["commit", () => commitOutcome(), "rejected"],
				["Quality's checks", () => qualityChecks(), ["quality: checking the 0 staged files with Biome and the comment rules."]],
				["global hook", () => globalHookLog(), ["pre-commit"]],
				["push", () => pushes(), "rejected"],
				[
					"global hooks with the push",
					() => globalHookLog(),
					["pre-commit", "pre-push", "origin", join(home, "remote.git"), expect.stringMatching(/^HEAD [a-f0-9]{40} refs\/heads\/main 0{40}$/u)],
				],
			]),
		);
	},
	CLI_TIMEOUT,
);
