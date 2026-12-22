import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { qualityInstalled, repositoryHas, repositoryStory } from "#test/repositoryStory.ts";
import { CLI_TIMEOUT } from "#testing/adapters/cli.ts";
import { withMatchers } from "#testing/assertThat.ts";

for (const [setting, value] of [
	["VCS section that is not an object", false],
	["VCS root that is not a path", { root: 7 }],
] as const) {
	repositoryStory.it(
		`a Biome config with a ${setting} makes quality lint invalid and names the biome rule as failed`,
		[
			qualityInstalled(),
			repositoryHas(
				{ content: "export const app = 1;\n", path: "src/app.ts" },
				{ content: JSON.stringify({ extends: ["@shivaedev/quality/biome/preset.json"], vcs: value }), path: "biome.json" },
			),
		],
		function* ({ outcome, runs, stderr }) {
			yield* runs("lint");

			yield* withMatchers((expect) =>
				outcomes([
					["exit", () => outcome(), "invalid"],
					["rule failure", () => stderr(), expect.stringContaining("rule biome failed")],
				]),
			);
		},
		CLI_TIMEOUT,
	);
}
