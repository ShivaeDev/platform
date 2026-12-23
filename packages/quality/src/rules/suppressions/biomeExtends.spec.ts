import { biomeOverrides } from "#rules/suppressions/biomeOverrides.ts";
import { repositoryShows, ruleStory } from "#test/ruleStory.ts";
import { assertThat } from "#testing/assertThat.ts";

const SHOP = {
	"base.json": '{ "extends": ["./deeper.json"] }',
	"biome.json": `{
	"extends": [
		"./base.json",
		"configs/house.json",
		"@acme/shop/lint", // reported: Extends "@acme/shop/lint", which weakens "lint/suspicious/own" for "**" without a declaration. Repair the code and restore the check in the preset.
		"@acme/conditions/biome", // reported: weakens "lint/suspicious/biomeCondition"
		"@acme/fallback/biome", // reported: weakens "lint/suspicious/fallback"
		"@acme/default/biome", // reported: weakens "lint/suspicious/defaultCondition"
		"@acme/patterns/strict", // reported: weakens "lint/suspicious/longestPattern"
		"@acme/patterns/loose", // reported: weakens "lint/suspicious/shortPattern"
		"@acme/text", // reported: weakens "lint/suspicious/text"
		"@acme/top", // reported: weakens "lint/suspicious/top"
		"@acme/main", // reported: weakens "lint/suspicious/main"
		"@acme/files/configs/strict.json", // reported: weakens "lint/suspicious/file"
		"@acme/nested",
		"@acme/missing/biome", // reported: Cannot resolve the Biome config "@acme/missing/biome" from node_modules.
		"@acme/default/other", // reported: Cannot resolve the Biome config "@acme/default/other"
		"@acme/outside/biome", // reported: Cannot resolve the Biome config "@acme/outside/biome"
		"@acme/empty/biome", // reported: Cannot read the Biome config "@acme/empty/biome" at node_modules/@acme/empty/biome.json: the file does not exist.
		"@acme/undeclared/biome" // reported: Cannot read the declarations shipped with "@acme/undeclared/biome" at node_modules/@acme/undeclared/declarations.json:
	]
}
`,
	"configs/house.json":
		'{ "linter": { "rules": { "suspicious": { "house": "off" } } } } // reported: Weakens "lint/suspicious/house" for "**" without a declaration.',
	"deeper.json": '{ "linter": { "rules": { "suspicious": { "deeper": "off" } } } }',
	"lint.json": '{ "linter": { "rules": { "suspicious": { "own": "off" } } } }',
	"node_modules/@acme/conditions/a.json": '{ "linter": { "rules": { "suspicious": { "biomeCondition": "off" } } } }',
	"node_modules/@acme/conditions/b.json": '{ "linter": { "rules": { "suspicious": { "ignored": "off" } } } }',
	"node_modules/@acme/conditions/package.json": '{ "exports": { "./biome": { "biome": "./a.json", "default": "./b.json" } } }',
	"node_modules/@acme/default/a.json": '{ "linter": { "rules": { "suspicious": { "ignored": "off" } } } }',
	"node_modules/@acme/default/b.json": '{ "linter": { "rules": { "suspicious": { "defaultCondition": "off" } } } }',
	"node_modules/@acme/default/package.json": '{ "exports": { "./biome": { "import": "./a.json", "default": "./b.json" } } }',
	"node_modules/@acme/empty/package.json": '{ "exports": { "./biome": "./biome.json" } }',
	"node_modules/@acme/fallback/a.json": '{ "linter": { "rules": { "suspicious": { "fallback": "off" } } } }',
	"node_modules/@acme/fallback/package.json": '{ "exports": { "./biome": [null, { "import": "./ignored.json" }, { "biome": "./a.json" }] } }',
	"node_modules/@acme/files/configs/strict.json": '{ "linter": { "rules": { "suspicious": { "file": "off" } } } }',
	"node_modules/@acme/files/package.json": "{}",
	"node_modules/@acme/main/b.json": '{ "linter": { "rules": { "suspicious": { "main": "off" } } } }',
	"node_modules/@acme/main/package.json": '{ "main": "b.json" }',
	"node_modules/@acme/nested/biome.json": '{ "extends": ["./inner.json"] }',
	"node_modules/@acme/nested/inner.json": '{ "linter": { "rules": { "suspicious": { "inner": "off" } } } }',
	"node_modules/@acme/nested/package.json": '{ "exports": "./biome.json" }',
	"node_modules/@acme/outside/package.json": '{ "exports": { "./biome": "../x.json" } }',
	"node_modules/@acme/patterns/a.json": '{ "linter": { "rules": { "suspicious": { "longestPattern": "off" } } } }',
	"node_modules/@acme/patterns/configs/loose.json": '{ "linter": { "rules": { "suspicious": { "shortPattern": "off" } } } }',
	"node_modules/@acme/patterns/configs/strict.json": '{ "linter": { "rules": { "suspicious": { "ignored": "off" } } } }',
	"node_modules/@acme/patterns/package.json": '{ "exports": { "./*": "./configs/*.json", "./str*": "./a.json" } }',
	"node_modules/@acme/text/b.json": '{ "linter": { "rules": { "suspicious": { "text": "off" } } } }',
	"node_modules/@acme/text/package.json": '{ "exports": "./b.json" }',
	"node_modules/@acme/top/a.json": '{ "linter": { "rules": { "suspicious": { "top": "off" } } } }',
	"node_modules/@acme/top/package.json": '{ "exports": { "default": "./a.json" } }',
	"node_modules/@acme/undeclared/biome.json": "{}",
	"node_modules/@acme/undeclared/declarations.json": '[{ "includes": ["**"], "reason": " ", "rule": "lint/style" }]',
	"node_modules/@acme/undeclared/package.json": '{ "exports": { "./biome": "./biome.json" } }',
	"package.json": '{ "name": "@acme/shop", "exports": { "./lint": "./lint.json" } }',
};

ruleStory.it(
	"a check that an extended config turns off is reported wherever Biome finds that config, and so is an entry that leads nowhere, and once the root config breaks only that is reported",
	[repositoryShows(SHOP)],
	function* ({ check, marked, messages, writes }) {
		yield* check(biomeOverrides);

		yield* assertThat(yield* marked(), (actual) => actual.toEqual(SHOP));

		yield* writes({ content: '{ "extends":', path: "biome.json" });
		yield* check(biomeOverrides);

		yield* assertThat(yield* messages(), (actual) => actual.toEqual(["Cannot read this Biome config: Expression expected."]));
	},
);
