import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { ciApplication } from "#test/ciApplication.ts";
import { repositoryHas, repositoryStory } from "#test/repositoryStory.ts";
import { CLI_TIMEOUT } from "#testing/adapters/cli.ts";

const BUILD_RUNS = "until grep -q build steps.txt; do sleep 0.02; done";

repositoryStory.it(
	"quality ci lints while it type-checks and builds, prints each step in turn, and when one failed and one was killed names both and runs no test",
	[repositoryHas(ciApplication({ build: "echo built", lint: `${BUILD_RUNS} && echo linted && exit 3`, typecheck: "kill -9 $$" }))],
	function* ({ outcome, reads, runs, stderr, stdout }) {
		yield* runs("ci");

		yield* outcomes([
			["exit", () => outcome(), "rejected"],
			["steps", () => reads("steps.txt"), expect.stringMatching(/^(?:(?:lint|typecheck|build)\n){3}$/u)],
			[
				"output",
				() => stdout(),
				expect.stringMatching(/pnpm run lint`\n[^`]*linted\n[\s\S]*pnpm run typecheck`\n[\s\S]*pnpm run build`\n[^`]*built\n/u),
			],
			[
				"summary",
				() => stderr(),
				"quality: ci failed 2 of 4 steps, so the tests did not run:\n  pnpm run lint (exit 3)\n  pnpm run typecheck (killed before it exited)\n",
			],
		]);
	},
	CLI_TIMEOUT,
);

repositoryStory.it(
	"quality ci passes an application whose every step passes, and gives its scripts no arguments of its own",
	[repositoryHas(ciApplication({}))],
	function* ({ outcome, runs, stdout }) {
		yield* runs("ci");

		yield* outcomes([
			["exit", () => outcome(), "passed"],
			["summary", () => stdout(), expect.stringMatching(/quality: running `pnpm run test`\nquality: ci passed 5 steps\.\n$/u)],
		]);
	},
	CLI_TIMEOUT,
);
