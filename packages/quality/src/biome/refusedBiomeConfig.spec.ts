import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { qualityInstalled, repositoryHas, repositoryStory } from "#test/repositoryStory.ts";
import { CLI_TIMEOUT } from "#testing/adapters/cli.ts";
import { config } from "#testing/adapters/tree.ts";
import { withMatchers } from "#testing/assertThat.ts";

const MERGE = "Cannot merge exceptions into invalid biome.json: files, includes or overrides has the wrong shape.";

const REFUSED = [
	["files-text", { files: false }, MERGE],
	["includes-text", { files: { includes: "src/**" } }, MERGE],
	["overrides-object", { overrides: {} }, MERGE],
	["vcs-boolean", { vcs: false }, "vcs has an incorrect type, expected an object"],
	["vcs-root-number", { vcs: { root: 7 } }, "root has an incorrect type, expected a string"],
] as const;

const EXCEPTIONS = `{ exceptions: [{ files: ["src/value.ts"], reason: "The external format requires it.", rules: ["biome/lint/suspicious/noExplicitAny"] }] }`;

repositoryStory.it(
	"a Biome config of the wrong shape stops the lint, which names the biome rule and says what is wrong",
	[
		qualityInstalled(...REFUSED.map(([folder]) => folder)),
		repositoryHas(
			...REFUSED.flatMap(([folder, settings]) => [
				{ content: JSON.stringify({ extends: ["@shivaedev/quality/biome/preset.json"], ...settings }), path: `${folder}/biome.json` },
				{ ...config(EXCEPTIONS), path: `${folder}/quality.config.ts` },
				{ content: "export const value: any = 1;\n", path: `${folder}/src/value.ts` },
			]),
		),
	],
	function* ({ runs }) {
		yield* withMatchers((expect) =>
			outcomes(
				REFUSED.map(
					([folder, , reason]) =>
						[
							folder,
							() => runs("lint", "--config", `${folder}/quality.config.ts`),
							expect.objectContaining({ outcome: "invalid", stderr: expect.stringMatching(new RegExp(`rule biome failed.*${reason}`, "su")) }),
						] as const,
				),
			),
		);
	},
	CLI_TIMEOUT,
);
