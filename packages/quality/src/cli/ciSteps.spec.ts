import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { ciApplication } from "#test/ciApplication.ts";
import { repositoryHas, repositoryStory } from "#test/repositoryStory.ts";
import { CLI_TIMEOUT } from "#testing/adapters/cli.ts";
import { withMatchers } from "#testing/assertThat.ts";

repositoryStory.it(
	"quality ci runs every later step after one failed and one was killed, such as for using too much memory, then names both and rejects",
	[repositoryHas(ciApplication({ lint: "exit 3", typecheck: "kill -9 $$" }))],
	function* ({ outcome, reads, runs, stderr }) {
		yield* runs("ci");

		yield* outcomes([
			["exit", () => outcome(), "rejected"],
			["steps", () => reads("steps.txt"), "lint\ntypecheck\nbuild\ntest\n"],
			["summary", () => stderr(), "quality: ci failed 2 of 5 steps:\n  pnpm run lint (exit 3)\n  pnpm run typecheck (killed before it exited)\n"],
		]);
	},
	CLI_TIMEOUT,
);

repositoryStory.it(
	"quality ci passes an application whose every step passes, and gives its scripts no arguments of its own",
	[repositoryHas(ciApplication({}))],
	function* ({ outcome, runs, stdout }) {
		yield* runs("ci");

		yield* withMatchers((expect) =>
			outcomes([
				["exit", () => outcome(), "passed"],
				["summary", () => stdout(), expect.stringMatching(/quality: running `pnpm run test`\nquality: ci passed 5 steps\.\n$/u)],
			]),
		);
	},
	CLI_TIMEOUT,
);
