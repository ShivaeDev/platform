import { Effect } from "effect";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { committed, qualityInstalled, repositoryHas, repositoryStory } from "#test/repositoryStory.ts";
import { CLI_TIMEOUT } from "#testing/adapters/cli.ts";
import { withMatchers } from "#testing/assertThat.ts";

const SOURCE = "@shivaedev/source";
const BUILT = { [SOURCE]: "./src/*.ts", default: "./dist/*.js", types: "./dist/*.d.ts" };

const INSTALLED = ["bin-only", "types-only", "written-types"].flatMap((name) => [
	{
		content: JSON.stringify({ license: "MIT", main: "index.js", name, types: "index.d.ts", version: "1.0.0" }),
		path: `node_modules/${name}/package.json`,
	},
	{ content: "export const value = 1;\n", path: `node_modules/${name}/index.js` },
	{ content: "export interface Value { readonly value: number }\n", path: `node_modules/${name}/index.d.ts` },
]);

const LIBRARY = [
	{ content: "node_modules/\ndist/\n", path: ".gitignore" },
	{ content: 'export default {\n\tsources: ["src"],\n};\n', path: "quality.config.ts" },
	{
		content: JSON.stringify({
			bin: "./dist/tool.js",
			dependencies: { "bin-only": "1.0.0", "types-only": "1.0.0", "written-types": "1.0.0" },
			exports: { "./*.ts": BUILT, "./written": { types: "./written.d.ts" } },
			imports: { "#*.ts": BUILT },
			name: "library",
			type: "module",
			version: "1.0.0",
		}),
		path: "package.json",
	},
	{ content: "export async function load(): Promise<number> {\n\treturn await Promise.resolve(1);\n}\n", path: "src/adapters/load.ts" },
	{
		content: 'import { load } from "#adapters/load.ts";\n\nexport function start(): void {\n\tload();\n}\n',
		path: "src/adapters/start.ts",
	},
	{ content: "export const tool = 1;\n", path: "src/tool.ts" },
	{ content: 'import type { Value } from "written-types";\n\nexport declare const written: Value;\n', path: "written.d.ts" },
	...INSTALLED,
];

const BUILD_OUTPUT = [
	{ content: "export declare function load(): Promise<number>;\n", path: "dist/adapters/load.d.ts" },
	{ content: "export async function load() {\n\treturn await Promise.resolve(1);\n}\n", path: "dist/adapters/load.js" },
	{ content: 'import type { Value } from "types-only";\nexport declare const tool: Value;\n', path: "dist/tool.d.ts" },
	{ content: 'import { value } from "bin-only";\nexport const tool = value;\n', path: "dist/tool.js" },
];

repositoryStory.it(
	"a full lint gives the same report with and without the build output that git ignores, which neither lends its types to Biome nor counts as a user of a dependency",
	[qualityInstalled(), repositoryHas(...LIBRARY), committed()],
	function* ({ runs, writes }) {
		const unbuilt = yield* runs("lint", "--full");
		yield* writes(...BUILD_OUTPUT);
		const built = yield* runs("lint", "--full");

		yield* withMatchers((expect) =>
			outcomes([
				["report with build output", () => Effect.succeed(built.stdout), unbuilt.stdout],
				["dependency only the built bin imports", () => Effect.succeed(built.stdout), expect.stringContaining("no longer needed: bin-only.")],
				["dependency only the built types import", () => Effect.succeed(built.stdout), expect.stringContaining("no longer needed: types-only.")],
				["dependency the written types import", () => Effect.succeed(built.stdout), expect.not.stringContaining("no longer needed: written-types")],
			]),
		);
	},
	CLI_TIMEOUT,
);
