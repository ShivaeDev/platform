import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { biomeFormatted, exceptionStory, repositoryHas, repositoryTracks } from "#test/exceptionStory.ts";
import { CLI_TIMEOUT } from "#testing/adapters/cli.ts";
import { config } from "#testing/adapters/tree.ts";
import { assertThat, withMatchers } from "#testing/assertThat.ts";

const ANY = "biome/lint/suspicious/noExplicitAny";
const REASON = "The external format requires it.";

for (const [type, result] of [
	["any", "passed"],
	["unknown", "rejected"],
] as const) {
	exceptionStory.it(
		`quality lint ${result === "passed" ? "keeps an active" : "rejects a stale"} Biome exception for a gitignored tracked file`,
		[
			repositoryHas(
				config(JSON.stringify({ exceptions: [{ files: ["src/parse.ts"], reason: REASON, rules: [ANY] }], sources: ["src"] })),
				{ content: `export function parse(text: string): ${type} {\n\treturn JSON.parse(text);\n}\n`, path: "src/parse.ts" },
				{ content: "node_modules/\nsrc/\n", path: ".gitignore" },
			),
			repositoryTracks("src/parse.ts"),
			biomeFormatted(),
		],
		function* ({ outcome, runs, stdout }) {
			yield* runs("lint");

			yield* assertThat(yield* outcome(), (actual) => actual.toBe(result));
			if (result === "rejected") {
				yield* assertThat(yield* stdout(), (actual) => actual.toContain(`${ANY} src/parse.ts matches no finding.`));
			}
		},
		CLI_TIMEOUT,
	);
}

exceptionStory.it(
	"quality lint rejects a Biome exception whose only matching diagnostic Quality already accepts as an Effect module",
	[
		repositoryHas(
			config(
				JSON.stringify({
					exceptions: [{ files: ["src/items.ts"], reason: REASON, rules: ["biome/lint/suspicious/noShadowRestrictedNames"] }],
					sources: ["src"],
				}),
			),
			{
				content: 'import { Array } from "effect";\n\nexport const items = Array;\n',
				path: "src/items.ts",
			},
		),
		biomeFormatted(),
	],
	function* ({ outcome, runs, stdout }) {
		yield* runs("lint");

		yield* withMatchers((expect) =>
			outcomes([
				["exit", () => outcome(), "rejected"],
				["stale pair", () => stdout(), expect.stringContaining("biome/lint/suspicious/noShadowRestrictedNames src/items.ts matches no finding.")],
			]),
		);
	},
	CLI_TIMEOUT,
);
