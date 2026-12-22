import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { biomeFormatted, qualityInstalled, repositoryHas, repositoryStory } from "#test/repositoryStory.ts";
import { FAST_RUN } from "#test/runs.ts";
import { trees } from "#test/trees.ts";
import { CLI_TIMEOUT } from "#testing/adapters/cli.ts";
import { withMatchers } from "#testing/assertThat.ts";

repositoryStory.it(
	"quality lint passes a tree whose only long files are a declaration and a file .gitignore lists, and counts the sources it checked",
	[qualityInstalled(), repositoryHas(...trees.clean), biomeFormatted()],
	function* ({ outcome, runs, stderr, stdout }) {
		yield* runs("lint");

		yield* outcomes([
			["error output", () => stderr(), ""],
			["exit", () => outcome(), "passed"],
			["report", () => stdout(), `quality: passed. 3 source files checked.\n\n${FAST_RUN}\n`],
		]);
	},
	CLI_TIMEOUT,
);

repositoryStory.it(
	"the quality executable rejects two files over the line limit under one structure/max-lines heading with a line each",
	[qualityInstalled(), repositoryHas(...trees.dirty), biomeFormatted()],
	function* ({ outcome, spawns, stderr, stdout }) {
		yield* spawns("lint");

		yield* withMatchers((expect) =>
			outcomes([
				["error output", () => stderr(), ""],
				["exit", () => outcome(), "rejected"],
				["heading", () => stdout(), expect.stringContaining("error structure/max-lines (2)\n")],
				["long file", () => stdout(), expect.stringContaining("  src/long.ts  4 lines exceeds the 3-line limit.")],
				["longer file", () => stdout(), expect.stringContaining("  src/longer.ts  6 lines exceeds the 3-line limit.")],
				["summary", () => stdout(), expect.stringContaining("quality: failed with 2 errors.")],
			]),
		);
	},
	CLI_TIMEOUT,
);
