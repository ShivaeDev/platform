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
	["no-includes", undefined, ["src/value.ts", "src/vendor/value.ts", "tools/value.ts"]],
	["every-file", ["**", "!**/vendor"], ["src/value.ts", "tools/value.ts"]],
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
					([folder, , checked]) =>
						[
							folder,
							() => runs("lint", "--config", `${folder}/quality.config.ts`),
							expect.objectContaining({
								stdout: expect.stringMatching(
									new RegExp(`noDebugger \\(${checked.length}\\)\\n${checked.map((path) => `  ${path}:1 [^\\n]*\\n`).join("")}`, "u"),
								),
							}),
						] as const,
				),
			),
		);
	},
	CLI_TIMEOUT,
);
