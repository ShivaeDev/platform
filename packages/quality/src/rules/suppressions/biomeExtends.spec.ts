import { biomeOverrides } from "#rules/suppressions/biomeOverrides.ts";
import { repositoryShows, ruleStory } from "#test/ruleStory.ts";
import { assertThat } from "#testing/assertThat.ts";

const SHOP = {
	"base.json": '{ "extends": ["./deeper.json"] }',
	"biome.json": `{
	"extends": [
		"./base.json",
		"configs/house.json",
		"@acme/strict/biome", // reported: Extends "@acme/strict/biome", which weakens "lint/suspicious/named" for "**" without a declaration. Repair the code and restore the check in the preset.
		"@acme/files/configs/strict.json", // reported: weakens "lint/suspicious/file"
		"@acme/nested/biome",
		"@acme/missing/biome", // reported: Cannot resolve the Biome config "@acme/missing/biome" from node_modules.
		"@acme/strict/other", // reported: Cannot resolve the Biome config "@acme/strict/other"
		"@acme/outside/biome", // reported: Cannot resolve the Biome config "@acme/outside/biome"
		"@acme/empty/biome", // reported: Cannot read the Biome config "@acme/empty/biome" at node_modules/@acme/empty/biome.json: the file does not exist.
		"@acme/undeclared/biome" // reported: Cannot read the declarations shipped with "@acme/undeclared/biome" at node_modules/@acme/undeclared/declarations.json:
	]
}
`,
	"configs/house.json":
		'{ "linter": { "rules": { "suspicious": { "house": "off" } } } } // reported: Weakens "lint/suspicious/house" for "**" without a declaration.',
	"deeper.json": '{ "linter": { "rules": { "suspicious": { "deeper": "off" } } } }',
	"node_modules/@acme/empty/package.json": '{ "exports": { "./biome": "./biome.json" } }',
	"node_modules/@acme/files/configs/strict.json": '{ "linter": { "rules": { "suspicious": { "file": "off" } } } }',
	"node_modules/@acme/files/package.json": "{}",
	"node_modules/@acme/nested/biome.json": '{ "extends": ["./inner.json"] }',
	"node_modules/@acme/nested/inner.json": '{ "linter": { "rules": { "suspicious": { "inner": "off" } } } }',
	"node_modules/@acme/nested/package.json": '{ "exports": { "./biome": "./biome.json" } }',
	"node_modules/@acme/outside/package.json": '{ "exports": { "./biome": "../x.json" } }',
	"node_modules/@acme/strict/biome.json": '{ "linter": { "rules": { "suspicious": { "named": "off" } } } }',
	"node_modules/@acme/strict/package.json": '{ "exports": { "./biome": "./biome.json" } }',
	"node_modules/@acme/undeclared/biome.json": "{}",
	"node_modules/@acme/undeclared/declarations.json": '[{ "includes": ["**"], "reason": " ", "rule": "lint/style" }]',
	"node_modules/@acme/undeclared/package.json": '{ "exports": { "./biome": "./biome.json" } }',
	"package.json": '{ "name": "@acme/shop" }',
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
