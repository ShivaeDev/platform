import { biomeOverrides } from "#rules/suppressions/biomeOverrides.ts";
import { repositoryShows, ruleStory } from "#test/ruleStory.ts";
import { assertThat } from "#testing/assertThat.ts";

function weak(rule: string): string {
	return `{ "linter": { "rules": { "suspicious": { "${rule}": "off" } } } }`;
}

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
	"configs/house.json": `${weak("house")} // reported: Weakens "lint/suspicious/house" for "**" without a declaration.`,
	"deeper.json": weak("deeper"),
	"lint.json": weak("own"),
	"node_modules/@acme/conditions/a.json": weak("biomeCondition"),
	"node_modules/@acme/conditions/b.json": weak("ignored"),
	"node_modules/@acme/conditions/package.json": '{ "exports": { "./biome": { "biome": "./a.json", "default": "./b.json" } } }',
	"node_modules/@acme/default/a.json": weak("ignored"),
	"node_modules/@acme/default/b.json": weak("defaultCondition"),
	"node_modules/@acme/default/package.json": '{ "exports": { "./biome": { "import": "./a.json", "default": "./b.json" } } }',
	"node_modules/@acme/empty/package.json": '{ "exports": { "./biome": "./biome.json" } }',
	"node_modules/@acme/fallback/a.json": weak("fallback"),
	"node_modules/@acme/fallback/package.json": '{ "exports": { "./biome": [null, { "import": "./ignored.json" }, { "biome": "./a.json" }] } }',
	"node_modules/@acme/files/configs/strict.json": weak("file"),
	"node_modules/@acme/files/package.json": "{}",
	"node_modules/@acme/main/b.json": weak("main"),
	"node_modules/@acme/main/package.json": '{ "main": "b.json" }',
	"node_modules/@acme/nested/biome.json": '{ "extends": ["./inner.json"] }',
	"node_modules/@acme/nested/inner.json": weak("inner"),
	"node_modules/@acme/nested/package.json": '{ "exports": "./biome.json" }',
	"node_modules/@acme/outside/package.json": '{ "exports": { "./biome": "../x.json" } }',
	"node_modules/@acme/patterns/a.json": weak("longestPattern"),
	"node_modules/@acme/patterns/configs/loose.json": weak("shortPattern"),
	"node_modules/@acme/patterns/configs/strict.json": weak("ignored"),
	"node_modules/@acme/patterns/package.json": '{ "exports": { "./*": "./configs/*.json", "./str*": "./a.json" } }',
	"node_modules/@acme/text/b.json": weak("text"),
	"node_modules/@acme/text/package.json": '{ "exports": "./b.json" }',
	"node_modules/@acme/top/a.json": weak("top"),
	"node_modules/@acme/top/package.json": '{ "exports": { "default": "./a.json" } }',
	"node_modules/@acme/undeclared/biome.json": "{}",
	"node_modules/@acme/undeclared/declarations.json": '[{ "includes": ["**"], "reason": " ", "rule": "lint/style" }]',
	"node_modules/@acme/undeclared/package.json": '{ "exports": { "./biome": "./biome.json" } }',
	"package.json": '{ "name": "@acme/shop", "exports": { "./lint": "./lint.json" } }',
};

ruleStory.it(
	"a check that an extended config turns off is reported wherever Biome finds that config, and so is an entry that leads nowhere",
	[repositoryShows(SHOP)],
	function* ({ check, marked }) {
		yield* check(biomeOverrides);

		yield* assertThat(yield* marked(), (actual) => actual.toEqual(SHOP));
	},
);
