import { biomeOverrides } from "#rules/suppressions/biomeOverrides.ts";
import { repositoryShows, ruleStory } from "#test/ruleStory.ts";
import { assertThat } from "#testing/assertThat.ts";

const SHOP = {
	"apps/web/biome.json": `{
	"root": false,
	"extends": ["@acme/lint/pages"] // reported: Extends "@acme/lint/pages", which weakens "lint/suspicious/noConsole" for "apps/web/**"
}
`,
	"biome.json": `{
	"extends": [
		"@acme/lint/biome" // reported: Extends "@acme/lint/biome", which weakens "lint/nursery/noFloatingPromises" for "**" without a declaration. Repair the code and restore the check in the preset. // reported: weakens "lint/security" for "**" // reported: weakens "lint/includes" for "src/**"
	],
	"files": {
		"includes": ["**", "!vendor"] // reported: Weakens "files/includes" for "**", "!vendor" without a declaration. Repair the code and remove the weakening setting.
	},
	"linter": {
		"enabled": true,
		"includes": ["**"],
		"rules": {
			"recommended": true,
			"complexity": "error",
			"performance": { "noBarrelFile": { "level": "error" } },
			"security": { "noGlobalEval": "error" },
			"style": {
				"noRestrictedImports": { // reported: A list here replaces the preset's list, so the imports the preset restricts are no longer reported. Remove the setting and declare the import border as a fence in quality.fences.config.ts.
					"level": "error",
					"options": { "patterns": [{ "group": ["left-pad"] }] }
				}
			},
			"suspicious": {
				"noConsole": "error",
				"noDebugger": "warn" // reported: Weakens "lint/suspicious/noDebugger" for "**"
			}
		}
	},
	"overrides": [
		{
			"includes": ["scripts/**"],
			"linter": {
				"rules": {
					"style": {
						"noDefaultExport": "off", // reported: Weakens "lint/style/noDefaultExport" for "scripts/**"
						"noRestrictedImports": { "level": "error" } // reported: replaces the preset's list
					}
				}
			}
		}
	]
}
`,
	"node_modules/@acme/lint/biome/biome.json": `{
	"files": { "includes": ["**", "!**/generated"] },
	"linter": {
		"enabled": false,
		"includes": ["src/**"],
		"rules": {
			"recommended": false,
			"complexity": { "noForEach": "off" },
			"nursery": { "noFloatingPromises": "off" },
			"performance": { "noBarrelFile": "off" },
			"security": "off",
			"style": { "noRestrictedImports": { "level": "error", "options": { "patterns": [{ "group": ["node:child_process"] }] } } },
			"suspicious": { "noConsole": "off" }
		}
	},
	"overrides": [{ "includes": ["**/*.config.ts"], "linter": { "rules": { "style": { "noDefaultExport": "off" } } } }]
}
`,
	"node_modules/@acme/lint/biome/declarations.json": `[
	{ "includes": ["**/*.config.ts"], "reason": "Tools load their config through the default export.", "rule": "lint/style/noDefaultExport" },
	{ "includes": ["!**/generated", "**"], "reason": "Generated code is not source.", "rule": "files/includes" }
]
`,
	"node_modules/@acme/lint/package.json": '{ "exports": { "./biome": "./biome/biome.json", "./pages": "./pages/biome.json" } }',
	"node_modules/@acme/lint/pages/biome.json": `{
	"linter": { "rules": { "suspicious": { "noConsole": "off" } } },
	"overrides": [{ "includes": ["**/*.page.ts"], "linter": { "rules": { "style": { "noDefaultExport": "off" } } } }]
}
`,
	"node_modules/@acme/lint/pages/declarations.json": `[
	{ "includes": ["**/*.page.ts"], "reason": "The router loads a page through its default export.", "rule": "lint/style/noDefaultExport" }
]
`,
};

ruleStory.it(
	"an app answers for what its own Biome config turns off, and for what its preset turns off unless the preset gives a reason or the app turns it back on",
	[repositoryShows(SHOP)],
	function* ({ check, marked }) {
		yield* check(biomeOverrides);

		yield* assertThat(yield* marked(), (actual) => actual.toEqual(SHOP));
	},
);
