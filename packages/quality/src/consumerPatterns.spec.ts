import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { consumerPatterns } from "#test/consumerPatterns.ts";
import { biomeFormatted, qualityInstalled, repositoryHas, repositoryStory } from "#test/repositoryStory.ts";
import { FAST_RUN } from "#test/runs.ts";
import { CLI_TIMEOUT } from "#testing/adapters/cli.ts";
import { config } from "#testing/adapters/tree.ts";

repositoryStory.it(
	"Quality lints a browser entry, router throwing adapters and a column helper bound to a feature without findings",
	[qualityInstalled(), repositoryHas(config('{ sources: ["src"] }'), ...consumerPatterns), biomeFormatted()],
	function* ({ outcome, runs, stdout }) {
		yield* runs("lint");

		yield* outcomes([
			["exit", () => outcome(), "passed"],
			["report", () => stdout(), `quality: passed. 5 source files checked.\n\n${FAST_RUN}\n`],
		]);
	},
	CLI_TIMEOUT,
);
