import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { qualityInstalled, repositoryHas, repositoryStory } from "#test/repositoryStory.ts";
import { CLI_TIMEOUT } from "#testing/adapters/cli.ts";
import { withMatchers } from "#testing/assertThat.ts";

const REASON = "The external format requires it.";
const ANY = "biome/lint/suspicious/noExplicitAny";
const SHADOW = "biome/lint/suspicious/noShadowRestrictedNames";

const PARSER = {
	content: "/** External format. */\nexport function parse(text: string): any {\n\treturn JSON.parse(text);\n}\n",
	path: "src/parse.ts",
};

const LEGACY = { content: PARSER.content, path: "src/legacy.ts" };

const exceptions = [
	{ files: ["src/missing.ts"], reason: REASON, rules: ["comments/no-jsdoc", ANY] },
	{ files: ["src/items.ts"], reason: REASON, rules: [SHADOW] },
	{ files: ["src/legacy.ts"], reason: REASON, rules: [ANY] },
	{ files: ["src/parse.ts"], reason: REASON, rules: ["tests/wait-on-events"] },
	{ files: ["src/parse.ts"], reason: REASON, rules: ["local/typo"] },
];

const LEGACY_OFF = { includes: ["src/legacy.ts"], linter: { rules: { suspicious: { noExplicitAny: "off" } } } };

repositoryStory.it(
	"lint refuses exceptions that cover nothing, cover a rule without exceptions or stand in biome.json, and a rule checked alone prints the exception that would allow its finding",
	[
		qualityInstalled(),
		repositoryHas(
			{ content: `export default ${JSON.stringify({ exceptions, sources: ["src"] })};\n`, path: "custom.config.ts" },
			{ content: JSON.stringify({ extends: ["@shivaedev/quality/biome/preset.json"], overrides: [LEGACY_OFF] }), path: "biome.json" },
			PARSER,
			LEGACY,
			// Quality accepts this shadowed name itself, because it is an Effect module.
			{ content: 'import { Array } from "effect";\n\nexport const items = Array;\n', path: "src/items.ts" },
		),
	],
	function* ({ outcome, runs, stdout }) {
		yield* runs("lint", "--config", "custom.config.ts");

		yield* withMatchers((expect) =>
			outcomes([
				["lint", () => outcome(), "rejected"],
				["Quality exception for a missing file", () => stdout(), expect.stringContaining("comments/no-jsdoc src/missing.ts matches no violation")],
				["Biome exception for a missing file", () => stdout(), expect.stringContaining("This Biome exception names a missing file")],
				["exception for what Quality accepts", () => stdout(), expect.stringContaining(`${SHADOW} src/items.ts matches no finding.`)],
				[
					"exception for a promise",
					() => stdout(),
					expect.stringContaining("tests/wait-on-events src/parse.ts names a rule that takes no exceptions"),
				],
				["exception for an unknown rule", () => stdout(), expect.stringContaining("local/typo src/parse.ts names no known rule")],
				["rule weakened in biome.json", () => stdout(), expect.stringContaining('Weakens "lint/suspicious/noExplicitAny"')],
			]),
		);

		yield* runs("lint", "--config", "custom.config.ts", "--rule", "comments/no-jsdoc", "--rule", "biome");

		yield* withMatchers((expect) => {
			function suggests(rule: string, path: string) {
				const entry = { files: [path], reason: "Explain why this exception is permanent.", rules: [rule] };
				return expect.stringContaining(`add to exceptions in custom.config.ts: ${JSON.stringify(entry)}`);
			}
			return outcomes([
				["exception for a Quality finding", () => stdout(), suggests("comments/no-jsdoc", LEGACY.path)],
				["exception for a Biome finding", () => stdout(), suggests(ANY, PARSER.path)],
			]);
		});
	},
	CLI_TIMEOUT,
);
