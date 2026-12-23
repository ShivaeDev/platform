import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { biomeFormatted, qualityInstalled, repositoryHas, repositoryStory } from "#test/repositoryStory.ts";
import { CLI_TIMEOUT } from "#testing/adapters/cli.ts";
import { withMatchers } from "#testing/assertThat.ts";

const SUPPRESSED = {
	content: "declare const raw: string;\n// @ts-expect-error The types reject it.\nexport const a: number = raw as unknown as number;\n",
	path: "src/a.ts",
};

const EMPTY_PATTERN_OFF = {
	content:
		'{\n\t"extends": ["@shivaedev/quality/biome/preset.json"],\n\t"overrides": [{ "includes": ["src/vitest.ts"], "linter": { "rules": { "correctness": { "noEmptyPattern": "off" } } } }]\n}\n',
	path: "biome.json",
};

const EXCUSED = {
	content: 'export default { exceptions: [{ files: ["src/a.ts"], reason: "Legacy code.", rules: ["suppressions/no-inline"] }] };\n',
	path: "quality.config.ts",
};

repositoryStory.it(
	"quality lint rejects an inline suppression even when the config excuses it, a double cast and an undeclared Biome override",
	[qualityInstalled(), repositoryHas(EMPTY_PATTERN_OFF, SUPPRESSED, EXCUSED), biomeFormatted()],
	function* ({ outcome, runs, stdout }) {
		yield* runs("lint");

		yield* withMatchers((expect) =>
			outcomes([
				["double cast", () => stdout(), expect.stringContaining('  src/a.ts:3  Casts through "unknown" to reach a type the value does not have.')],
				["exit", () => outcome(), "rejected"],
				["inline suppression", () => stdout(), expect.stringContaining('  src/a.ts:2  Suppresses a check: "@ts-expect-error".')],
				["refused excuse", () => stdout(), expect.stringContaining("suppressions/no-inline src/a.ts names a rule that takes no exceptions.")],
				[
					"undeclared override",
					() => stdout(),
					expect.stringContaining('  biome.json:3  Weakens "lint/correctness/noEmptyPattern" for "src/vitest.ts" without a declaration.'),
				],
			]),
		);
	},
	CLI_TIMEOUT,
);
