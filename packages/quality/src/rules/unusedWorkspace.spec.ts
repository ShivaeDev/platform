import { unusedCode } from "#rules/unusedCode.ts";
import { repositoryHas, ruleStory } from "#test/ruleStory.ts";
import { assertThat } from "#testing/assertThat.ts";

const SOURCE = "@shivaedev/source";

const ROOT = [
	{
		content: JSON.stringify({
			knip: {
				ignore: ["**"],
				ignoreDependencies: ["left-pad"],
				ignoreExportsUsedInFile: true,
				rules: { exports: "off", files: "off", unlisted: "off" },
			},
			name: "fixture",
			private: true,
			scripts: { check: `node --conditions=${SOURCE} packages/app/src/fromRoot.ts` },
			type: "module",
			workspaces: ["packages/*"],
		}),
		path: "package.json",
	},
	{ content: "node_modules/\n**/dist/\n", path: ".gitignore" },
	{ content: 'import { documentation } from "./documentation.ts";\nNumber.isFinite(documentation);\n', path: "script/published.ts" },
	{ content: "export const documentation = 1;\nexport const unusedDocumentation = 2;\n", path: "script/documentation.ts" },
];

const APP = [
	{
		content: JSON.stringify({
			dependencies: { "left-pad": "1.3.0" },
			imports: {
				"#*.tsx": { [SOURCE]: "./src/*.tsx", default: "./dist/*.js", types: "./dist/*.d.ts" },
				"#forgotten.ts": "./src/forgotten.ts",
			},
			name: "app",
			private: true,
			scripts: {
				"check:published": `env -u NODE_OPTIONS node --conditions=${SOURCE} --env-file-if-exists=../../.env.local ../../script/published.ts`,
				"check:sibling": `node --conditions=${SOURCE} '../tool/src/fromSibling.ts'`,
				"start": "node wrapper.ts -- node src/start.ts",
			},
			type: "module",
		}),
		path: "packages/app/package.json",
	},
	{ content: "{}\n", path: "packages/app/tsconfig.json" },
	{
		content: '{"extends":"./tsconfig.json","compilerOptions":{"rootDir":"src","outDir":"dist"}}\n',
		path: "packages/app/tsconfig.build.json",
	},
	{
		content: `import "missing-package";
import { view } from "#view.tsx";
import { used } from "./values.ts";
Number.isFinite(view + used);
`,
		path: "packages/app/src/start.ts",
	},
	{ content: "export const used = 1;\nexport const unused = 2;\nexport type Unused = string;\n", path: "packages/app/src/values.ts" },
	{ content: "export const view = 1;\nexport const unusedView = 2;\n", path: "packages/app/src/view.tsx" },
	{ content: "export const view = 1;\nexport const unusedView = 2;\n", path: "packages/app/dist/view.js" },
	{ content: "Number.isFinite(1);\n", path: "packages/app/src/fromRoot.ts" },
	{ content: "export const story = 1;\n", path: "packages/app/src/view.stories.ts" },
	{ content: "export const helper = 1;\n", path: "packages/app/src/test-support/helper.ts" },
	{ content: 'import { helper } from "./test-support/helper.ts";\nNumber.isFinite(helper);\n', path: "packages/app/src/values.unit.spec.ts" },
	{ content: "export const orphan = 1;\n", path: "packages/app/src/orphan.ts" },
	{ content: "export const forgotten = 1;\n", path: "packages/app/src/forgotten.ts" },
];

const NEIGHBOURS = [
	{
		content: `{"name":"tool","private":true,"type":"module","bin":"./dist/cli.js","imports":{"#*.ts":{"${SOURCE}":"./src/*.ts","default":"./dist/*.js"}}}`,
		path: "packages/tool/package.json",
	},
	{ content: 'import { flags } from "#flags.ts";\nNumber.isFinite(flags);\n', path: "packages/tool/src/cli.ts" },
	{ content: "export const flags = 1;\n", path: "packages/tool/src/flags.ts" },
	{ content: "Number.isFinite(1);\n", path: "packages/tool/src/fromSibling.ts" },
	{
		content: `{"name":"library","type":"module","exports":{"./*.ts":{"${SOURCE}":"./src/*.ts","types":"./dist/*.d.ts","default":"./dist/*.js"}}}`,
		path: "packages/library/package.json",
	},
	{ content: "export const publicValue = 1;\n", path: "packages/library/src/publicValue.ts" },
	{ content: '{"name":"exact","type":"module","exports":{".":"./dist/publicValue.js"}}', path: "packages/exact/package.json" },
	{ content: "export const publicValue = 1;\n", path: "packages/exact/src/publicValue.ts" },
];

ruleStory.it(
	"code/unused names everything a workspace no longer needs, whatever the manifest tells Knip to ignore, and keeps what exports, bins, scripts of any package, stories, specs and import aliases reach",
	[repositoryHas(...ROOT, ...APP, ...NEIGHBOURS)],
	function* ({ check, findings }) {
		yield* check(unusedCode);

		yield* assertThat(
			(yield* findings()).map(({ file, subject }) => `${file} ${subject ?? ""}`),
			(actual) =>
				actual.toEqual([
					"packages/app/package.json dependencies:left-pad",
					"packages/app/package.json subpaths:#forgotten.ts",
					"packages/app/src/forgotten.ts files:packages/app/src/forgotten.ts",
					"packages/app/src/orphan.ts files:packages/app/src/orphan.ts",
					"packages/app/src/start.ts unlisted:missing-package",
					"packages/app/src/values.ts exports:unused",
					"packages/app/src/values.ts types:Unused",
					"packages/app/src/view.tsx exports:unusedView",
					"script/documentation.ts exports:unusedDocumentation",
				]),
		);
	},
);
