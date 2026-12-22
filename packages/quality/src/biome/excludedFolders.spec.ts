import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { qualityInstalled, repositoryHas, repositoryStory } from "#test/repositoryStory.ts";
import { CLI_TIMEOUT } from "#testing/adapters/cli.ts";
import { config } from "#testing/adapters/tree.ts";
import { withMatchers } from "#testing/assertThat.ts";

const EXCLUSIONS = config(
	JSON.stringify({
		exceptions: ["generated", "fixtures"].map((folder) => ({
			files: ["**", `!**/${folder}`],
			reason: "Another tool writes these files.",
			rules: ["biome/files/includes"],
		})),
	}),
);

const REPOSITORIES = [
	["no-includes", undefined, /noDebugger \(3\)\n {2}src\/value\.ts:1 .*\n {2}src\/vendor\/value\.ts:1 .*\n {2}tools\/value\.ts:1 /u],
	["every-file", ["**", "!**/vendor"], /noDebugger \(2\)\n {2}src\/value\.ts:1 .*\n {2}tools\/value\.ts:1 /u],
] as const;

repositoryStory.it(
	"Biome leaves out the folders the config declares, and keeps the exclusions of the repository's own Biome config",
	[
		qualityInstalled(...REPOSITORIES.map(([folder]) => folder)),
		repositoryHas(
			...REPOSITORIES.flatMap(([folder, includes]) => [
				{
					content: `// The repository's own settings\n${JSON.stringify({ extends: ["@shivaedev/quality/biome/preset.json"], files: { includes } })}\n`,
					path: `${folder}/biome.jsonc`,
				},
				{ ...EXCLUSIONS, path: `${folder}/quality.config.ts` },
				...["src/value.ts", "src/vendor/value.ts", "src/generated/value.ts", "src/fixtures/value.ts", "tools/value.ts"].map((path) => ({
					content: "debugger;\n",
					path: `${folder}/${path}`,
				})),
			]),
		),
	],
	function* ({ runs }) {
		yield* withMatchers((expect) =>
			outcomes(
				REPOSITORIES.map(
					([folder, , report]) =>
						[
							folder,
							() => runs("lint", "--config", `${folder}/quality.config.ts`),
							expect.objectContaining({ stdout: expect.stringMatching(report) }),
						] as const,
				),
			),
		);
	},
	CLI_TIMEOUT,
);
