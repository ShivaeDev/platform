import { biomeOverrides } from "#rules/suppressions/biomeOverrides.ts";
import { repositoryShows, ruleStory } from "#test/ruleStory.ts";
import { assertThat } from "#testing/assertThat.ts";

const SHOP = {
	"biome.base.json": `{
	"overrides": [
		{
			"includes": ["**/*.test.ts"],
			"linter": { "rules": { "style": { "noNonNullAssertion": "off" } } } // reported: "lint/style/noNonNullAssertion" for "**/*.test.ts"
		}
	]
}
`,
	"biome.json": `{
	"extends": ["./biome.base.json", "./missing.json"],
	"files": {
		"includes": ["**", "!**/dist", "!!vendor"] // reported: Weakens "files/includes" for "**", "!**/dist", "!!vendor" without a declaration. Repair the code and remove the weakening setting.
	},
	"linter": {
		"enabled": false, // reported: "lint" for "**"
		"includes": ["src/**"], // reported: "lint/includes" for "src/**"
		"domains": {
			"next": "all",
			"react": "none" // reported: "lint/domains/react"
		},
		"rules": {
			"recommended": false, // reported: "lint/recommended"
			"preset": "none", // reported: "lint/recommended"
			"style": "off", // reported: "lint/style" for "**"
			"security": "on",
			"a11y": {
				"recommended": false // reported: "lint/a11y"
			},
			"complexity": {
				"noExcessiveCognitiveComplexity": "error",
				"useLiteralKeys": "off" // reported: "lint/complexity/useLiteralKeys" for "**"
			}
		}
	},
	"assist": {
		"enabled": false, // reported: "assist" for "**"
		"includes": ["**"],
		"actions": {
			"recommended": false, // reported: "assist/recommended"
			"source": {
				"organizeImports": { "level": "off" }, // reported: "assist/source/organizeImports"
				"useSortedAttributes": "on",
				"useSortedKeys": "off" // reported: "assist/source/useSortedKeys"
			}
		}
	},
	"formatter": {
		"enabled": false, // reported: "format" for "**"
		"includes": ["**", "!*.md"], // reported: "format/includes" for "**", "!*.md"
		"indentStyle": "tab",
		"lineWidth": 150
	},
	"css": {
		"linter": { "enabled": false } // reported: "css/lint"
	},
	"javascript": {
		"assist": { "enabled": false } // reported: "javascript/assist"
	},
	"json": {
		"formatter": { "enabled": false } // reported: "json/format"
	},
	"overrides": [
		{
			"includes": ["src/a.ts", "src/b.ts"],
			"linter": {
				"rules": {
					"suspicious": {
						"noExplicitAny": "warn", // reported: "lint/suspicious/noExplicitAny" for "src/a.ts", "src/b.ts"
						"noThenProperty": { "level": "info" } // reported: "lint/suspicious/noThenProperty" for "src/a.ts", "src/b.ts"
					}
				}
			}
		}
	]
}
`,
	"packages/broken/biome.json": `// reported: Cannot read this Biome config: Expression expected.
{ "linter":`,
	"packages/web/biome.jsonc": `// The web app has its own config.
{
	"extends": "//",
	"linter": {
		"enabled": true,
		"rules": {
			"a11y": "off", // reported: "lint/a11y" for "packages/web/**"
			"preset": "recommended"
		}
	},
	"overrides": [
		{
			"includes": ["!src/**"],
			"formatter": { "enabled": false } // reported: "format" for "!packages/web/src/**"
		}
	]
}
`,
};

ruleStory.it(
	"every setting that turns a check off or down, or keeps files out of it, is reported at its line in each Biome config, and so is a config nobody can read",
	[repositoryShows(SHOP)],
	function* ({ check, marked }) {
		yield* check(biomeOverrides);

		yield* assertThat(yield* marked(), (actual) =>
			actual.toEqual({ ...SHOP, "missing.json": "// reported: Cannot read this Biome config: the file does not exist." }),
		);
	},
);
