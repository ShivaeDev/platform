import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { manifestStory, repositoryHas } from "#test/manifestStory.ts";
import { CLI_TIMEOUT } from "#testing/adapters/cli.ts";
import { withMatchers } from "#testing/assertThat.ts";

const BROKEN = {
	"packages/bins/package.json": '{"bin":[]}',
	"packages/dependencies/package.json": '{"dependencies":[]}',
	"packages/unfinished/package.json": '{"name":',
};

manifestStory.it(
	"quality lint reports each broken package.json in one line instead of once per rule that reads it, and quality fix stops at it",
	[repositoryHas(...Object.entries(BROKEN).map(([path, content]) => ({ content, path })))],
	function* ({ reportLines, outcome, runs, stderr, stdout }) {
		yield* runs("lint");
		yield* withMatchers((expect) =>
			outcomes([
				["error output", () => stderr(), ""],
				["exit", () => outcome(), "rejected"],
				["rule", () => stdout(), expect.stringContaining("manifests/valid (3)")],
				...Object.keys(BROKEN).map(
					(path) => [`lines naming ${path}`, () => reportLines(path), [expect.stringContaining("Invalid package manifest")]] as const,
				),
			]),
		);

		yield* runs("fix");
		yield* withMatchers((expect) =>
			outcomes([
				["fix", () => outcome(), "invalid"],
				["its error", () => stderr(), expect.stringMatching(/packages\/bins\/package\.json.*Invalid package manifest/u)],
			]),
		);
	},
	CLI_TIMEOUT,
);
