import { unusedCode } from "#rules/unusedCode.ts";
import { effectResolves } from "#test/effectPolicyFiles.ts";
import { programmaticEntries } from "#test/programmaticEntries.ts";
import { repositoryLinks, repositoryShows, ruleStory } from "#test/ruleStory.ts";
import { packageRoot } from "#testing/adapters/tree.ts";
import { assertThat } from "#testing/assertThat.ts";

const ESBUILD = `import { build } from "esbuild";
function unused() { return build({ entryPoints: ["src/abandoned.ts"] }); }`;
const ROLLDOWN = `import { build, watch } from "rolldown";
function unused() { return build({ input: "src/abandoned.ts" }); }`;
const BUNDLE = `${ESBUILD}
const entries = ["src/main.ts", "src/preload.ts"];
function bundle(entryPoints: string[]) { return build({ entryPoints }); }`;

// Each is the script/build.ts of a package of its own, and reaches that package's src/main.ts and src/preload.ts.
const BUILDS = {
	"bun": 'Bun.build({ entrypoints: ["src/main.ts", "src/preload.ts"] });',
	"bun-dirname": `import { dirname, join } from "node:path";
const root = dirname(import.meta.dirname);
await Bun.build({ entrypoints: [join(root, "src/main.ts"), join(root, "src/preload.ts")] });`,
	"bun-mapped": `const configs = [{ entrypoints: ["src/main.ts"] }, { entrypoints: ["src/preload.ts"] }];
configs.map((config) => Bun.build(config));`,
	"esbuild-aliased": 'import { build as bundle } from "esbuild"; bundle({ entryPoints: { main: "src/main.ts", preload: "src/preload.ts" } });',
	"esbuild-commonjs": `${ESBUILD}
import { resolve as absolute } from "node:path";
build({ entryPoints: [absolute(__dirname, "../src/main.ts"), absolute(__dirname, "../src/preload.ts")] });`,
	"esbuild-context": `import bundler from "esbuild";
const options = { entryPoints: ["src/main.ts", "src/preload.ts"] } as const;
bundler.context(options);`,
	"esbuild-directory": `${ESBUILD}
import { resolve } from "node:path";
build({ absWorkingDir: resolve(import.meta.dirname, "../src"), entryPoints: ["main.ts", resolve(process.cwd(), "src/preload.ts")] });`,
	"esbuild-dirname": `${ESBUILD}
import path from "node:path";
const root = path.dirname(import.meta.dirname);
build({ entryPoints: [path.join(root, "src/main.ts"), path.join(import.meta.dirname, "../src/preload.ts")] });`,
	"esbuild-effect": `${BUNDLE}
import { Effect } from "effect";
void Effect.runPromise(Effect.gen(function* () { yield* Effect.promise(() => bundle(entries)); }));`,
	"esbuild-helper": `${BUNDLE}
bundle(entries);`,
	"esbuild-mapped": `${ESBUILD}
const configs = [{ entryPoints: ["src/main.ts"] }, { entryPoints: ["src/preload.ts"] }];
configs.map((config) => build(config));`,
	"esbuild-spread": `${BUNDLE}
bundle([...entries]);`,
	"esbuild-sync": `import * as bundler from "esbuild";
bundler.buildSync({ entryPoints: [{ in: "src/main.ts", out: "src/abandoned.ts" }, { in: "src/preload.ts", out: "preload" }] });`,
	"esbuild-url": `${ESBUILD}
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const root = dirname(fileURLToPath(import.meta.url));
build({ entryPoints: [join(root, "../src/main.ts"), join(root, "../src/preload.ts")] });`,
	"rolldown-calls": `${ROLLDOWN}
build({ input: "src/main.ts" });
watch({ input: { preload: "src/preload.ts" } });`,
	"rolldown-dirname": `${ROLLDOWN}
import { dirname, join } from "node:path";
const root = dirname(import.meta.dirname);
build({ input: [join(root, "src/main.ts"), join(root, "src/preload.ts")] });`,
	"rolldown-lists": `${ROLLDOWN}
const main = { input: "src/main.ts" };
const configs = [{ input: "src/preload.ts" }];
build([main]);
watch(configs);`,
	"rolldown-mapped": `${ROLLDOWN}
const configs = [{ input: ["src/main.ts"] }, { input: "src/preload.ts" }];
const resolved = configs;
await Promise.all(resolved.map((config) => build(config)));`,
};

const IMPORTED_HELPERS = {
	"packages/esbuild-imported/package.json":
		'{ "name": "esbuild-imported", "type": "module", "scripts": { "build": "node script/build.ts" }, "devDependencies": { "esbuild": "*" } }',
	"packages/esbuild-imported/script/build.ts": 'import { bundle } from "./bundle.ts"; bundle(["src/main.ts", "src/preload.ts"]);\n',
	"packages/esbuild-imported/script/bundle.ts":
		'import { build } from "esbuild"; export function bundle(entryPoints: string[]) { return build({ entryPoints }); }\n',
	"packages/rolldown-aliased/package.json": `{ "name": "rolldown-aliased", "type": "module", "imports": { "#script/*": "./script/*" },
	"scripts": { "build": "node script/build.ts" }, "devDependencies": { "effect": "*", "rolldown": "*" } }`,
	"packages/rolldown-aliased/script/adapters/bundler.ts": `import { join } from "node:path";
import { Effect } from "effect";
import { build, watch } from "rolldown";
const configs = (root: string) => [{ input: join(root, "src", "main.ts") }, { input: join(root, "src", "preload.ts") }];
export const bundleMainAndPreload = (root: string) => Effect.promise(() => Promise.all(configs(root).map((config) => build(config))));
export const watchAll = (root: string) => watch(configs(root));
`,
	"packages/rolldown-aliased/script/build.ts": `import { dirname } from "node:path";
import { Effect } from "effect";
import { bundleMainAndPreload } from "#script/adapters/bundler.ts";
const desktopRoot = dirname(import.meta.dirname);
void Effect.runPromise(Effect.gen(function* () { yield* bundleMainAndPreload(desktopRoot); }));
`,
};

const TOOLS = ["effect", "esbuild", "rolldown"];

const BUILT_PACKAGES = {
	...IMPORTED_HELPERS,
	...Object.fromEntries(
		Object.entries(BUILDS).flatMap(([name, script]) => [
			[
				`packages/${name}/package.json`,
				JSON.stringify({
					devDependencies: Object.fromEntries(TOOLS.filter((tool) => script.includes(`from "${tool}"`)).map((tool) => [tool, "*"])),
					name,
					scripts: { build: "node script/build.ts" },
					type: "module",
				}),
			],
			[`packages/${name}/script/build.ts`, script],
		]),
	),
	...Object.fromEntries(
		[...Object.keys(BUILDS), "esbuild-imported", "rolldown-aliased"].flatMap((name) => [
			[`packages/${name}/src/abandoned.ts`, "// reported: Unused file\nexport const abandoned = 1;"],
			[`packages/${name}/src/main.ts`, 'import { used } from "./shared.ts"; console.log(used);'],
			[`packages/${name}/src/preload.ts`, "export const preload = 1;"],
			[`packages/${name}/src/shared.ts`, "export const used = 1;\nexport const forgotten = 2; // reported"],
		]),
	),
	".dependency-cruiser.ts": "export default {};",
	".gitignore": "node_modules/\n",
	"package.json":
		'{ "name": "workspace", "private": true, "type": "module", "workspaces": ["packages/*"], "scripts": { "build": "node script/build.ts" }, "devDependencies": { "rolldown": "*" } }',
	"script/build.ts": 'import { build } from "rolldown"; build({ input: "src/main.ts" });',
	"script/test/vitest.config.ts": "export default {};",
	"src/abandoned.ts": "// reported\nexport const abandoned = 1;",
	"src/main.ts": "export const main = 1;",
};

ruleStory.it(
	"the entries of esbuild, Rolldown and Bun count as used however the build script writes them, and only what no build reaches is reported",
	[effectResolves(), repositoryShows(BUILT_PACKAGES)],
	function* ({ check, marked }) {
		yield* check(unusedCode);

		yield* assertThat(yield* marked(), (actual) => actual.toEqual(BUILT_PACKAGES));
	},
);

ruleStory.it(
	"a bundler call counts only inside a module the build runs, and a path that is merely mentioned keeps nothing used",
	[programmaticEntries()],
	function* ({ check, findings }) {
		yield* check(unusedCode);

		yield* assertThat(
			(yield* findings()).map(({ subject }) => subject).filter((subject) => !subject?.startsWith("dependencies:")),
			(actual) =>
				actual.toEqual([
					"files:apps/desktop/script/abandoned.ts",
					"files:apps/desktop/script/notes.ts",
					"files:apps/desktop/src/abandoned.ts",
					"exports:abandonedExport",
					"files:apps/desktop/src/mentioned.ts",
					"files:apps/desktop/src/unshipped.ts",
				]),
		);
	},
);

const SPAWN = 'import { spawn } from "node:child_process";';

// Each is a package whose scripts/task.ts nothing imports.
const STARTED_SCRIPTS = {
	"packages/mocking/package.json":
		'{ "name": "mocking", "type": "module", "scripts": { "test": "vitest run" }, "devDependencies": { "vitest": "*" } }',
	"packages/mocking/src/main.test.ts": 'import { vi } from "vitest"; vi.mock("../scripts/task.ts", () => ({}));',
	"packages/quoting/package.json": '{ "name": "quoting", "type": "module", "scripts": { "start": "node \\"scripts/task.ts\\"" } }',
	"packages/spawning/package.json": '{ "name": "spawning", "type": "module", "scripts": { "start": "node src/main.ts" } }',
	"packages/spawning/src/main.ts": `${SPAWN} spawn("node", ["scripts/task.ts"]);`,
	"packages/testing/package.json":
		'{ "name": "testing", "type": "module", "scripts": { "test": "vitest run" }, "devDependencies": { "vitest": "*" } }',
	"packages/testing/src/main.test.ts": `${SPAWN} import { test } from "vitest"; test("runs", () => { spawn("node", ["scripts/task.ts"]); });`,
	...Object.fromEntries(
		["mocking", "quoting", "spawning", "testing"].flatMap((name) => [
			[`packages/${name}/scripts/task.ts`, 'import { task } from "../src/task.ts"; task();'],
			[`packages/${name}/src/abandoned.ts`, "// reported\nexport const abandoned = 1;"],
			[`packages/${name}/src/task.ts`, "export const task = () => 1;"],
		]),
	),
	".gitignore": "node_modules/\n",
	"package.json": '{ "name": "workspace", "private": true, "type": "module", "workspaces": ["packages/*"] }',
};

ruleStory.it(
	"a script that is spawned, quoted in a package script or mocked in a test counts as used with everything it imports",
	[repositoryLinks("node_modules/vitest", `${packageRoot}/node_modules/vitest`), repositoryShows(STARTED_SCRIPTS)],
	function* ({ check, marked }) {
		yield* check(unusedCode);

		yield* assertThat(yield* marked(), (actual) => actual.toEqual(STARTED_SCRIPTS));
	},
);
