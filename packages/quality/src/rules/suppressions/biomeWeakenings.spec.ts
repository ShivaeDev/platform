import { biomeOverrides } from "#rules/suppressions/biomeOverrides.ts";
import { repositoryShows, ruleStory } from "#test/ruleStory.ts";
import { assertThat } from "#testing/assertThat.ts";

const SHOP = {
	"apps/admin/biome.json":
		'// reported: Extend "@shivaedev/quality/biome/preset.json" and nothing else, or "//" for the root config. Without it Biome drops the shared checks\n{ "root": false }',
	"apps/shop/biome.json": '{ "extends": ["@shivaedev/quality/biome/preset.json"] }',
	"biome.json": `{
	"extends": ["@shivaedev/quality/biome/preset.json", "@acme/lint/biome"], // reported: Extend "@shivaedev/quality/biome/preset.json" and nothing else.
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
			},
			"nursery": {
				"noShadow": { "level": "error" }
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
					"style": {
						"noRestrictedImports": { "level": "error" } // reported: A list here replaces the preset's list, so the imports the preset restricts are no longer reported. Remove the setting and declare the import border as a fence in quality.fences.config.ts.
					},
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
	"every setting that turns a check off or down, or keeps files out of it, is reported at its line in each Biome config, and so is a config that nobody can read or that extends anything but the shared preset",
	[repositoryShows(SHOP)],
	function* ({ check, marked }) {
		yield* check(biomeOverrides);

		yield* assertThat(yield* marked(), (actual) => actual.toEqual(SHOP));
	},
);
