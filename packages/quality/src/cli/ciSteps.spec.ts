import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { ciApplication } from "#test/ciApplication.ts";
import { ciSignal } from "#test/ciSignal.ts";
import { repositoryHas, repositoryStory } from "#test/repositoryStory.ts";
import { CLI_TIMEOUT } from "#testing/adapters/cli.ts";

const EVERY_STEP = "lint\ntypecheck\nbuild\ntest\n";

repositoryStory.it(
	"quality ci runs typecheck, build and test after lint failed, then names both failed steps and rejects",
	[repositoryHas(ciApplication({ lint: "exit 1", test: "exit 3" }))],
	function* ({ outcome, reads, runs, stderr }) {
		yield* runs("ci");

		yield* outcomes([
			["exit", () => outcome(), "rejected"],
			["steps", () => reads("steps.txt"), EVERY_STEP],
			["summary", () => stderr(), "quality: ci failed 2 of 5 steps:\n  pnpm run lint (exit 1)\n  pnpm run test (exit 3)\n"],
		]);
	},
	CLI_TIMEOUT,
);

repositoryStory.it(
	"quality ci lists a step that was killed, such as for using too much memory, and still runs the later steps",
	[repositoryHas(ciApplication({ lint: "exit 1", typecheck: "kill -9 $$" }))],
	function* ({ outcome, reads, runs, stderr }) {
		yield* runs("ci");

		yield* outcomes([
			["exit", () => outcome(), "rejected"],
			["steps", () => reads("steps.txt"), EVERY_STEP],
			["summary", () => stderr(), "quality: ci failed 2 of 5 steps:\n  pnpm run lint (exit 1)\n  pnpm run typecheck (killed before it exited)\n"],
		]);
	},
	CLI_TIMEOUT,
);

for (const signal of ["SIGINT", "SIGTERM"] as const) {
	ciSignal.it(
		`${signal} while quality ci runs a step after a failed one stops the run without starting the next step or printing a summary`,
		[],
		function* ({ outcome, ownErrorLines, receives, steps }) {
			yield* receives(signal);

			yield* outcomes([
				["exit", () => outcome(), "interrupted"],
				["steps", () => steps(), "lint\ntypecheck\n"],
				["lines from quality in the error output", () => ownErrorLines(), []],
			]);
		},
		CLI_TIMEOUT,
	);
}
