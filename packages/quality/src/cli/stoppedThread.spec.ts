import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { effectInstalled, environmentSets, qualityInstalled, repositoryHas, repositoryStory } from "#test/repositoryStory.ts";
import { CLI_TIMEOUT } from "#testing/adapters/cli.ts";
import { withMatchers } from "#testing/assertThat.ts";

const STOPS_THREADS = 'import { isMainThread } from "node:worker_threads"; if (!isMainThread) process.exit(0);';

repositoryStory.it(
	"a lint whose package checks stop without an answer ends as could not run, even when their thread reports success",
	[
		qualityInstalled(),
		effectInstalled(),
		repositoryHas(
			{ content: "export const value = 1;\n", path: "src/value.ts" },
			{ content: "packages:\n  - packages/*\n", path: "pnpm-workspace.yaml" },
			{ content: '{ "name": "piece" }\n', path: "packages/piece/package.json" },
			{ content: "export const part = 1;\n", path: "packages/piece/src/part.ts" },
		),
		environmentSets({ "NODE_OPTIONS": `--import=data:text/javascript,${encodeURIComponent(STOPS_THREADS)}` }),
	],
	function* ({ outcome, spawns, stderr }) {
		yield* spawns("lint", "--full");

		yield* withMatchers((expect) =>
			outcomes([
				["lint", () => outcome(), "invalid"],
				["reason", () => stderr(), expect.stringContaining("a thread stopped with exit code 0 before it answered")],
			]),
		);
	},
	CLI_TIMEOUT,
);
