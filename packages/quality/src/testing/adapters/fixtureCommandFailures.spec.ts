import { expect } from "@effect/vitest";
import { committed, qualityInstalled, repositoryHas, repositoryStory } from "#test/repositoryStory.ts";
import { CLI_TIMEOUT } from "#testing/adapters/cli.ts";

repositoryStory.it(
	"a fixture Biome cannot parse fails formatting with Biome's report",
	[qualityInstalled(), repositoryHas({ content: "export const broken = (;\n", path: "src/broken.ts" })],
	function* ({ formats }) {
		const answer = yield* formats();

		expect(answer).toStrictEqual({ refusedBy: "biome", report: expect.stringContaining("src/broken.ts") });
	},
	CLI_TIMEOUT,
);

repositoryStory.it(
	"merging a branch git does not know fails with git's message instead of reading as a conflict",
	[qualityInstalled(), committed()],
	function* ({ merges }) {
		const answer = yield* merges("missing");

		expect(answer).toStrictEqual({ refusedBy: "git", report: expect.stringContaining("missing") });
	},
	CLI_TIMEOUT,
);
