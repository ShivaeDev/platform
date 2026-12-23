import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { manifestsNoTestKits } from "#rules/manifestsNoTestKits.ts";
import { repositoryHas, repositoryShows, ruleStory } from "#test/ruleStory.ts";
import { assertThat, withMatchers } from "#testing/assertThat.ts";

const HELPER = "export const helper = 1;\n";

const PUBLISHED = {
	"packages/blocked/package.json": '{ "name": "blocked", "exports": { "./*.ts": "./src/*.ts", "./testing.ts": null } }',
	"packages/blocked/src/testing.ts": HELPER,
	"packages/condition/package.json": `// reported: Runtime package "condition" publishes testing modules: ./src/testing.ts. Move the helper into @shivaedev/test-kits
{ "name": "condition", "exports": { ".": { "import": "./src/testing.ts" } } }`,
	"packages/fallback/package.json": `// reported: publishes testing modules: ./src/testing.ts.
{ "name": "fallback", "exports": { ".": [null, "./src/testing.ts"] } }`,
	"packages/main/package.json": `// reported: publishes testing modules: ./src/testing.ts.
{ "name": "main", "main": "./src/testing.ts" }`,
	"packages/named/package.json": '{ "name": "named", "exports": { "./*.ts": "./src/*.ts" } }',
	"packages/named/src/testingTools.ts": HELPER,
	"packages/private/package.json":
		'{ "name": "private", "private": true, "exports": { "./*.ts": "./src/*.ts" }, "dependencies": { "@shivaedev/test-kits": "workspace:*" } }',
	"packages/private/src/testing.ts": HELPER,
	"packages/spec/package.json": `// reported: publishes testing modules: ./src/helper.test.ts.
{ "name": "spec", "exports": { "./helper": "./src/helper.test.ts" } }`,
	"packages/subpath/package.json": `// reported: publishes testing modules: ./testing.
{ "name": "subpath", "exports": { "./testing": "./src/helper.ts" } }`,
	"packages/support/package.json": `// reported: publishes testing modules: ./src/test-support/helper.ts.
{ "name": "support", "exports": { "./helper": "./src/test-support/helper.ts" } }`,
	"packages/unexported/package.json":
		'{ "name": "unexported", "exports": { "./live.ts": "./src/live.ts" }, "devDependencies": { "@shivaedev/test-kits": "workspace:*", "vitest": "catalog:" } }',
	"packages/unexported/src/testing.ts": HELPER,
	"packages/wildcard/package.json": `// reported: publishes testing modules: src/server/testing/helper.ts, src/testing.ts.
{ "name": "wildcard", "exports": { "./*.ts": "./src/*.ts" } }`,
	"packages/wildcard/src/server/testing/helper.ts": HELPER,
	"packages/wildcard/src/testing.ts": HELPER,
	...Object.fromEntries(
		["test", "test-story", "test-sql", "test-kits", "vitest-rerun", "quality", "build"].map((name) => [
			`packages/${name}/package.json`,
			`{ "name": "@shivaedev/${name}", "exports": { "./testing": "./src/testing.ts" }, "peerDependencies": { "@shivaedev/test-story": "workspace:*" } }`,
		]),
	),
};

ruleStory.it(
	"a runtime package that publishes a testing module is reported; private packages and Platform's own test tools may publish theirs",
	[repositoryShows(PUBLISHED)],
	function* ({ check, marked }) {
		yield* check(manifestsNoTestKits);

		yield* assertThat(yield* marked(), (actual) => actual.toEqual(PUBLISHED));
	},
);

const TEST_PACKAGES = {
	"@shivaedev/test": "1.0.0",
	"@shivaedev/test-kits": "1.0.0",
	"@shivaedev/test-sql": "1.0.0",
	"@shivaedev/test-story": "1.0.0",
	"vitest": "5.0.0",
};

ruleStory.it(
	"a runtime package that makes its consumers install a test package is reported in each field that ships, even as an optional peer",
	[
		repositoryHas({
			content: JSON.stringify({
				dependencies: { ...TEST_PACKAGES, effect: "4.0.0" },
				devDependencies: TEST_PACKAGES,
				name: "@acme/runtime",
				optionalDependencies: TEST_PACKAGES,
				peerDependencies: TEST_PACKAGES,
				peerDependenciesMeta: { vitest: { optional: true } },
			}),
			path: "packages/runtime/package.json",
		}),
	],
	function* ({ check, findings, messages }) {
		yield* check(manifestsNoTestKits);

		yield* withMatchers((expect) =>
			outcomes([
				[
					"reported",
					() => findings(),
					["dependencies", "peerDependencies", "optionalDependencies"].flatMap((field) =>
						Object.keys(TEST_PACKAGES).map((name) => ({
							file: "packages/runtime/package.json",
							message: expect.any(String),
							subject: `${field}.${name}`,
						})),
					),
				],
				[
					"advice",
					() => messages(),
					expect.arrayContaining([
						'Runtime package "@acme/runtime" declares test package "vitest" in peerDependencies. Move the helper into @shivaedev/test-kits and keep test dependencies in devDependencies.',
					]),
				],
			]),
		);
	},
);
