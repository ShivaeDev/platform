import { manifestsExportsShape } from "#rules/manifestsExportsShape.ts";
import { repositoryHas, repositoryShows, ruleStory } from "#test/ruleStory.ts";
import { assertThat } from "#testing/assertThat.ts";

const WORKSPACE = { "package.json": '{ "name": "workspace", "private": true, "workspaces": ["modules/*"] }' };

const BUILT = '{ "@shivaedev/source": "./src/*.ts", "types": "./dist/*.d.ts", "default": "./dist/*.js" }';

const EXPORTS = {
	...WORKSPACE,
	"modules/asset-alias/package.json": `// reported: Export "./preset.json" does not preserve the module's file path.
{ "name": "asset-alias", "exports": { "./*.ts": ${BUILT}, "./preset.json": "./biome/preset.json" } }`,
	"modules/asset-without-extension/package.json": `// reported: Export "./biome" does not preserve the module's file path.
{ "name": "asset-without-extension", "exports": { "./*.ts": ${BUILT}, "./biome": "./biome/preset.json" } }`,
	"modules/assets/package.json": `{ "name": "assets", "exports": { "./*.ts": ${BUILT}, "./biome/preset.json": "./biome/preset.json" } }`,
	"modules/built-only/package.json": `// reported: Export "./*.ts" does not preserve the module's file path.
{ "name": "built-only", "exports": { "./*.ts": { "@shivaedev/source": "./src/*.ts", "default": "./dist/*.js" } } }`,
	"modules/code-as-asset/package.json": `// reported: Export "./module.js" does not preserve the module's file path.
{ "name": "code-as-asset", "exports": { "./*.ts": ${BUILT}, "./module.js": "./module.js" } }`,
	"modules/double-star/package.json": `// reported: Export "./**/*.ts" does not preserve the module's file path.
{ "name": "double-star", "exports": { "./**/*.ts": { "source": "./src/**/*.ts", "types": "./dist/**/*.d.ts", "default": "./dist/**/*.js" } } }`,
	"modules/extra-condition/package.json": `// reported: Export "./*.ts" does not preserve the module's file path.
{ "name": "extra-condition", "exports": { "./*.ts": { "source": "./src/*.ts", "types": "./dist/*.d.ts", "node": "./dist/*.js", "default": "./dist/*.js" } } }`,
	"modules/flat-build/package.json": `// reported: Export "./*.ts" does not preserve the module's file path.
{ "name": "flat-build", "exports": { "./*.ts": { "source": "./src/*.ts", "types": "./dist/*.d.ts", "default": "./dist/server/*.js" } } }`,
	"modules/flat-source/package.json": `// reported: Export "./*.ts" does not preserve the module's file path.
{ "name": "flat-source", "exports": { "./*.ts": { "source": "./src/server/*.ts", "types": "./dist/*.d.ts", "default": "./dist/*.js" } } }`,
	"modules/flat-types/package.json": `// reported: Export "./*.ts" does not preserve the module's file path.
{ "name": "flat-types", "exports": { "./*.ts": { "source": "./src/*.ts", "types": "./dist/server/*.d.ts", "default": "./dist/*.js" } } }`,
	"modules/javascript/package.json": `// reported: Export "./*.js" does not preserve the module's file path.
{ "name": "javascript", "exports": { "./*.js": { "source": "./src/*.js", "types": "./dist/*.d.ts", "default": "./dist/*.js" } } }`,
	"modules/license/package.json": `// reported: Export "./license" does not preserve the module's file path.
{ "name": "license", "exports": { "./*.ts": ${BUILT}, "./license": "./license" } }`,
	"modules/list/package.json": `// reported: The exports field must be a subpath map.
{ "name": "list", "exports": ["./dist/index.js"] }`,
	"modules/module-alias/package.json": `// reported: Export "./better-auth.ts" does not preserve the module's file path.
{ "name": "module-alias", "exports": { "./*.ts": ${BUILT}, "./better-auth.ts": {
	"source": "./src/server/better-auth/mount.ts", "types": "./dist/server/better-auth/mount.d.ts", "default": "./dist/server/better-auth/mount.js" } } }`,
	"modules/named-modules/package.json": `// reported: The exports field needs exactly one non-null wildcard; found 0. // reported: Export "./client.ts" does not preserve the module's file path.
{ "name": "named-modules", "exports": { "./client.ts": { "source": "./src/client.ts", "types": "./dist/client.d.ts", "default": "./dist/client.js" } } }`,
	"modules/no-exports/package.json": `// reported: The exports field must be a subpath map.
{ "name": "no-exports", "exports": null }`,
	"modules/no-modules/package.json": '{ "name": "no-modules", "exports": { "./package.json": "./package.json" } }',
	"modules/no-prefix/package.json": `// reported: Export "*.ts" does not preserve the module's file path.
{ "name": "no-prefix", "exports": { "*.ts": ${BUILT} } }`,
	"modules/null-folder/package.json": `// reported: Export "./internal/*" blocks module imports with null. Remove the null entry so callers can import each module.
{ "name": "null-folder", "exports": { "./*.ts": ${BUILT}, "./internal/*": null } }`,
	"modules/null-module/package.json": `// reported: Export "./private.ts" blocks module imports with null. Remove the null entry so callers can import each module.
{ "name": "null-module", "exports": { "./*.ts": ${BUILT}, "./private.ts": null } }`,
	"modules/one-folder/package.json": `{ "name": "one-folder", "exports": { "./server/*.ts": {
	"@shivaedev/source": "./src/server/*.ts", "types": "./dist/server/*.d.ts", "default": "./dist/server/*.js" } } }`,
	"modules/one-target/package.json": `// reported: The exports field must be a subpath map.
{ "name": "one-target", "exports": "./dist/index.js" }`,
	"modules/own-condition/package.json": `{ "name": "own-condition", "exports": { "./*.ts": {
	"source": "./src/*.ts", "types": "./dist/*.d.ts", "default": "./dist/*.js" } } }`,
	"modules/root-only/package.json": `// reported: The exports field needs exactly one non-null wildcard; found 0.
{ "name": "root-only", "exports": { ".": "./dist/index.js", "./package.json": "./package.json" } }`,
	"modules/source-as-private/package.json": `// reported: Export "./*" does not preserve the module's file path.
{ "name": "source-as-private", "exports": { "./*": "./src/*" } }`,
	"modules/source-at-root/package.json": `// reported: Export "./*" does not preserve the module's file path.
{ "name": "source-at-root", "exports": { "./*": "./*" } }`,
	"modules/source-only/package.json": `// reported: Export "./*.ts" does not preserve the module's file path.
{ "name": "source-only", "private": false, "exports": { "./*.ts": "./src/*.ts" } }`,
	"modules/standard/package.json": `{ "name": "standard", "exports": { ".": "./dist/index.js", "./*.ts": ${BUILT}, "./package.json": "./package.json" } }`,
	"modules/two-wildcards/package.json": `// reported: The exports field needs exactly one non-null wildcard; found 2.
{ "name": "two-wildcards", "exports": { "./*.ts": ${BUILT}, "./server/*.ts": {
	"@shivaedev/source": "./src/server/*.ts", "types": "./dist/server/*.d.ts", "default": "./dist/server/*.js" } } }`,
};

const IMPORTS = {
	...WORKSPACE,
	"modules/built/package.json": `{ "name": "built", "imports": {
	"#*.ts": ${BUILT}, "#client/*.tsx": "./src/client/*.tsx", "#package.json": "./package.json", "#test/*": "./src/test-support/*" } }`,
	"modules/direct/package.json": '{ "name": "direct", "imports": { "#*.ts": "./src/*.ts" } }',
	"modules/extra-condition/package.json": `// reported: Import "#*.ts" must preserve the path from the source root.
{ "name": "extra-condition", "imports": { "#*.ts": { "source": "./src/*.ts", "types": "./dist/*.d.ts", "node": "./dist/*.js", "default": "./dist/*.js" } } }`,
	"modules/no-types/package.json": `// reported: Import "#*.ts" must preserve the path from the source root.
{ "name": "no-types", "imports": { "#*.ts": { "@shivaedev/source": "./src/*.ts", "default": "./dist/*.js" } } }`,
	"modules/other-names/package.json": '{ "name": "other-names", "imports": { "#package.json": "./package.json" } }',
	"modules/server-build/package.json": `// reported: Import "#*.ts" must preserve the path from the source root.
{ "name": "server-build", "imports": { "#*.ts": { "source": "./src/*.ts", "types": "./dist/*.d.ts", "default": "./dist/server/*.js" } } }`,
	"modules/server-direct/package.json": `// reported: Import "#*.ts" must preserve the path from the source root. Map it to "./src/*.ts", or to source "./src/*.ts", types "./dist/*.d.ts" and default "./dist/*.js". Include subfolders in import specifiers, for example "#server/module.ts".
{ "name": "server-direct", "imports": { "#*.ts": "./src/server/*.ts" } }`,
	"modules/server-source/package.json": `// reported: Import "#*.ts" must preserve the path from the source root.
{ "name": "server-source", "imports": { "#*.ts": { "source": "./src/server/*.ts", "types": "./dist/*.d.ts", "default": "./dist/*.js" } } }`,
	"modules/server-types/package.json": `// reported: Import "#*.ts" must preserve the path from the source root.
{ "name": "server-types", "imports": { "#*.ts": { "source": "./src/*.ts", "types": "./dist/server/*.d.ts", "default": "./dist/*.js" } } }`,
	"modules/test-folder/package.json": `// reported: Import "#test/*" must map to "./src/test-support/*". Keep test helpers under the source root’s test-support folder.
{ "name": "test-folder", "imports": { "#test/*": "./test/*" } }`,
};

const PRIVATE = {
	...WORKSPACE,
	"modules/alias/package.json": `// reported: Export "./server.ts" does not preserve the module's file path.
{ "name": "alias", "private": true, "exports": { "./*.ts": "./src/*.ts", "./server.ts": "./src/server/module.ts" } }`,
	"modules/built/package.json": `{ "name": "built", "private": true, "exports": { "./*.ts": ${BUILT} }, "imports": { "#test/*": "./src/test-support/*" } }`,
	"modules/extensions/package.json": `// reported: found 2. // reported: For a private package without a src/ folder, the single entry "./*": "./*" // reported: Export "./*.tsx" does not
{ "name": "extensions", "private": true, "exports": { "./*.ts": "./*.ts", "./*.tsx": "./*.tsx" } }`,
	"modules/flat/package.json": `// reported: For a private package, mapping "./*.ts" directly to "./src/*.ts", or "./*" to "./src/*" to preserve both .ts and .tsx extensions, is also accepted.
{ "name": "flat", "private": true, "exports": { "./*.ts": "./src/server/*.ts" } }`,
	"modules/flat/src/server/app.ts": "export const app = 1;\n",
	"modules/other-package/package.json": `// reported: Import "#test/*" must map to "./src/test-support/*" or the package’s own test/, tests/ or test-support/ tree.
{ "name": "other-package", "private": true, "imports": { "#test/*": "./test/../../other/test/*" } }`,
	"modules/outside/package.json": `// reported: Import "#test/*" must map to "./src/test-support/*" or
{ "name": "outside", "private": true, "imports": { "#test/*": "../other/test/*" } }`,
	"modules/root-with-source/package.json": `// reported: Export "./*" does not preserve the module's file path.
{ "name": "root-with-source", "private": true, "exports": { "./*": "./*" } }`,
	"modules/root-with-source/src/app.ts": "export const app = 1;\n",
	"modules/root/app.ts": "export const app = 1;\n",
	"modules/root/package.json": '{ "name": "root", "private": true, "exports": { "./*": "./*" } }',
	"modules/source-folder/package.json": `// reported: Import "#test/*" must map to "./src/test-support/*" or
{ "name": "source-folder", "private": true, "imports": { "#test/*": "./src/other/*" } }`,
	"modules/source/package.json":
		'{ "name": "source", "private": true, "exports": { "./*.ts": "./src/*.ts" }, "imports": { "#test/*": "./test/support/*" } }',
	"modules/test-support/package.json": '{ "name": "test-support", "private": true, "imports": { "#test/*": "./test-support/*" } }',
	"modules/tests/package.json": '{ "name": "tests", "private": true, "exports": { "./*": "./src/*" }, "imports": { "#test/*": "./tests/*" } }',
	"modules/two-wildcards/package.json": `// reported: The exports field needs exactly one non-null wildcard; found 2.
{ "name": "two-wildcards", "private": true, "exports": { "./*.ts": "./src/*.ts", "./server/*.ts": "./src/server/*.ts" } }`,
};

for (const [title, example] of [
	["a package exports each module at its file path through one wildcard, and each asset at its own path", EXPORTS],
	["a package's own import alias keeps the path from the source root, and its test alias stays in test-support", IMPORTS],
	["a private package may export its sources and keep its test alias in a test tree of its own", PRIVATE],
] as const) {
	ruleStory.it(title, [repositoryShows(example)], function* ({ check, marked }) {
		yield* check(manifestsExportsShape);

		yield* assertThat(yield* marked(), (actual) => actual.toEqual(example));
	});
}

ruleStory.it(
	"a repository of one package hears the whole repair for its own manifest",
	[
		repositoryHas({
			content: `{ "name": "library", "exports": { "./*.ts": ${BUILT}, "./alias.ts": "./src/server/module.ts" }, "imports": { "#*.ts": "./src/*.ts" } }`,
			path: "package.json",
		}),
	],
	function* ({ check }) {
		yield* assertThat(yield* check(manifestsExportsShape), (actual) =>
			actual.toEqual([
				{
					file: "package.json",
					message:
						'Export "./alias.ts" does not preserve the module\'s file path. Import the module at its file path through the single "./*.ts" wildcard (for example, "./server/better-auth/mount.ts" for "./src/server/better-auth/mount.ts"). Map it to source "./src/*.ts", types "./dist/*.d.ts" and default "./dist/*.js"; remove aliases and per-file module exports. Non-code assets must use their exact file paths.',
					subject: "./alias.ts",
				},
			]),
		);
	},
);
