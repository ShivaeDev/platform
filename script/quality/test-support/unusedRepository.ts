import { readFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { NodeServices } from "@effect/platform-node";
import { Effect } from "effect";
import { runQuality } from "@shivaedev/quality/testing/adapters/cli.ts";
import { writes } from "@shivaedev/quality/testing/adapters/hookRepository.ts";
import { linkWorkspace } from "@shivaedev/quality/testing/adapters/linkWorkspace.ts";
import { qualityTree } from "@shivaedev/quality/testing/adapters/qualityTree.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";

function repository() {
	return qualityTree([
		{ content: '{"name":"fixture","private":true,"type":"module","workspaces":["packages/*"]}', path: "package.json" },
		{ content: 'export default { sources: ["packages"] };', path: "quality.config.ts" },
		{
			content:
				'{"name":"app","private":true,"type":"module","bin":{"app":"./dist/launch.js"},"scripts":{"start":"node wrapper.ts -- node src/start.ts"}}',
			path: "packages/app/package.json",
		},
		{ content: 'import { used } from "./values.ts";\nconsole.log(used);\n', path: "packages/app/src/start.ts" },
		{ content: "export const used = 1;\nexport const unused = 2;\nexport type Unused = string;\n", path: "packages/app/src/values.ts" },
		{ content: "export const orphan = 1;\n", path: "packages/app/src/orphan.ts" },
		{
			content:
				'{"name":"library","type":"module","exports":{"./*.ts":{"@shivaedev/source":"./src/*.ts","types":"./dist/*.d.ts","default":"./dist/*.js"}}}',
			path: "packages/library/package.json",
		},
		{ content: "export const publicValue = 1;\n", path: "packages/library/src/publicValue.ts" },
		{ content: "export const helper = 1;\n", path: "packages/app/src/test-support/helper.ts" },
		{ content: 'import { helper } from "./test-support/helper.ts";\nconsole.log(helper);\n', path: "packages/app/src/values.unit.spec.ts" },
		{ content: "console.log(1);\n", path: "packages/app/src/launch.ts" },
		{ content: "export const view = 1;\n", path: "packages/app/src/view.stories.ts" },
		{ content: '{"name":"exact","type":"module","exports":{".":"./src/publicValue.ts"}}', path: "packages/exact/package.json" },
		{ content: "export const publicValue = 1;\n", path: "packages/exact/src/publicValue.ts" },
	]);
}

export const unusedRepository = storyKit({
	create: () => Effect.acquireRelease(repository(), (root) => Effect.sync(() => rmSync(root, { force: true, recursive: true }))),
	layer: NodeServices.layer,
	name: "Quality unused code",
	stages: ["repository"],
	verbs: (root, story) => ({
		cli: (...args: readonly string[]) =>
			Effect.suspend(() => {
				story.tell(`quality ${args.join(" ")}`);
				return runQuality(root, ...args);
			}),
		read: (path: string) => readFileSync(join(root, path), "utf8"),
	}),
});

export const dependencyDebt = unusedRepository.trait(
	"repository",
	"an application declares an unused dependency and imports a missing one",
	(root) => {
		writes(
			root,
			"packages/app/package.json",
			'{"name":"app","private":true,"type":"module","bin":{"app":"./dist/launch.js"},"scripts":{"start":"node wrapper.ts -- node src/start.ts"},"dependencies":{"left-pad":"1.3.0"}}',
		);
		writes(root, "packages/app/src/start.ts", 'import "missing-package";\nimport { used } from "./values.ts";\nconsole.log(used);\n');
	},
);

export const providedDependency = unusedRepository.trait(
	"repository",
	"an application imports a piece brought by its declared entry point",
	(root) => {
		writes(
			root,
			"packages/app/package.json",
			'{"name":"app","private":true,"type":"module","scripts":{"start":"node src/start.ts"},"dependencies":{"@shivaedev/platform":"workspace:*"}}',
		);
		writes(root, "packages/platform/package.json", '{"name":"@shivaedev/platform","dependencies":{"@demo/component":"workspace:*"}}');
		writes(
			root,
			"packages/component/package.json",
			'{"name":"@demo/component","exports":{"./*.ts":{"@shivaedev/source":"./src/*.ts","types":"./dist/*.d.ts","default":"./dist/*.js"}}}',
		);
		writes(root, "packages/component/src/component.ts", "export const component = 1;\n");
		writes(root, "packages/app/src/start.ts", 'import { component } from "@demo/component/component.ts";\nconsole.log(component);\n');
		linkWorkspace(root, "@demo/component", "packages/component");
	},
);

export const exceptionRequested = unusedRepository.trait("repository", "an author requests an unused-code exception", (root) => {
	writes(
		root,
		"quality.config.ts",
		'export default { sources: ["packages"], exceptions: [{ files: ["packages/app/src/orphan.ts"], reason: "Kept for later.", rules: ["code/unused"] }] };\n',
	);
});

export const optionsRequested = unusedRepository.trait("repository", "an author requests unused-code options", (root) => {
	writes(root, "quality.config.ts", 'export default { sources: ["packages"], rules: { "code/unused": { options: { ignore: ["**"] } } } };\n');
});

export const nativeSuppressions = unusedRepository.trait("repository", "the manifest contains Knip suppressions", (root) => {
	writes(
		root,
		"package.json",
		JSON.stringify({
			knip: {
				ignore: ["**"],
				ignoreDependencies: ["left-pad"],
				ignoreExportsUsedInFile: true,
				rules: { exports: "off", files: "off", unlisted: "off" },
			},
			name: "fixture",
			private: true,
			type: "module",
			workspaces: ["packages/*"],
		}),
	);
});

export const sourceImports = unusedRepository.trait("repository", "a clean package declares source-conditioned import aliases", (root) => {
	writes(
		root,
		"packages/app/package.json",
		JSON.stringify({
			imports: { "#*.tsx": { "@shivaedev/source": "./src/*.tsx", default: "./dist/*.js", types: "./dist/*.d.ts" } },
			name: "app",
			private: true,
			scripts: { start: "node src/start.ts" },
			type: "module",
		}),
	);
	writes(root, "packages/app/src/start.ts", 'import { used } from "#aliased.tsx";\nNumber.isFinite(used);\n');
	writes(root, "packages/app/src/aliased.tsx", "export const used = 1;\nexport const unused = 2;\n");
});

export const compiledImports = unusedRepository.trait("repository", "the package has emitted its source imports", (root) => {
	writes(root, ".gitignore", "node_modules/\n**/dist/\n");
	writes(root, "packages/app/tsconfig.json", "{}\n");
	writes(root, "packages/app/tsconfig.build.json", '{"extends":"./tsconfig.json","compilerOptions":{"rootDir":"src","outDir":"dist"}}\n');
	writes(root, "packages/app/dist/aliased.js", "export const used = 1;\nexport const unused = 2;\n");
});

export const unusedSubpathImport = unusedRepository.trait("repository", "a package declares an import alias that nothing imports", (root) => {
	writes(
		root,
		"packages/app/package.json",
		JSON.stringify({
			imports: { "#aliased.tsx": "./src/aliased.tsx", "#forgotten.tsx": "./src/forgotten.tsx" },
			name: "app",
			private: true,
			scripts: { start: "node src/start.ts" },
			type: "module",
		}),
	);
	writes(root, "packages/app/src/start.ts", 'import { used } from "#aliased.tsx";\nNumber.isFinite(used);\n');
	writes(root, "packages/app/src/aliased.tsx", "export const used = 1;\n");
	writes(root, "packages/app/src/forgotten.tsx", "export const forgotten = 1;\n");
});
