import type { Files } from "#package-check/test-support/archives.ts";

function module(path: string): readonly (readonly [string, string])[] {
	return [
		[`src/${path}.ts`, "export {};\n"],
		[`dist/${path}.js`, "export {};\n"],
	];
}

function modules(source: string, built = source) {
	return { "@shivaedev/source": `./src/${source}.ts`, import: `./dist/${built}.js` };
}

export const soundBoard = {
	bin: { board: "./bin/source.ts" },
	exports: {
		"./*.ts": modules("*"),
		"./board.css": "./board.css",
		"./browser/responses/*": null,
		"./browser/responses/schema.ts": modules("browser/responses/schema"),
		"./cli.ts": modules("cli"),
		"./loadQuery.ts": null,
		"./router.ts": modules("loadQuery"),
		"./rpc/*.ts": modules("server/rpc/*"),
		"./server/*": null,
	},
	files: ["dist", "src", "board.css", "CHANGELOG.md"],
	name: "@example/board",
	publishConfig: { bin: { board: "./dist/cli.js", "board-watch": "./dist/watch.js" } },
	version: "0.0.0",
};

// src/rpc/PageUrl.ts has no build, because the narrower "./rpc/*.ts" pattern hides it.
export const soundFiles: Files = {
	...Object.fromEntries(
		["board", "browser/responses/form", "browser/responses/schema", "loadQuery", "server/rpc/present"].flatMap((path) => module(path)),
	),
	"bin/source.ts": 'import "#cli.ts";\n',
	"board.css": ":root {}\n",
	"dist/cli.js": "process.exit(1);\n",
	"dist/watch.js": "process.exit(1);\n",
	"src/cli.ts": "export {};\n",
	"src/rpc/PageUrl.ts": "export {};\n",
	"src/watch.ts": "export {};\n",
};

export const faultyBoard = {
	bin: { board: "./dist/cli.js" },
	dependencies: { effect: "^4.0.0" },
	exports: { ".": "./dist/library.js" },
	files: ["dist", "src", "!src/drafts", "CHANGELOG.md"],
	imports: { "#error": "./dist/error.js" },
	name: "@example/board",
	peerDependencies: { "@effect/platform-node": "4.0.0" },
	version: "1.0.0",
};

export const faultyFiles: Files = {
	"dist/board.test.js": "export {};\n",
	"dist/cli.d.ts": 'export type Failure = import("#error").Failure;\n',
	"dist/cli.js": 'import "#error";\nawait import("#gone");\n',
	"dist/cli.js.map": JSON.stringify({ sources: ["../src/cli.ts"], version: 3 }),
	"src/drafts/idea.ts": "export {};\n",
	"src/generated/old.ts": "export {};\n",
};

// Git ignores src/generated, so a package packed before `generate` ran lacks it.
export const ungeneratedFiles: Files = {
	"src/notes.ts":
		'import { defineModule } from "@shivaedev/contract/defineModule.ts";\nimport { query } from "@shivaedev/contract/operation.ts";\n\nconst List = query("list", {\n\treads: () => [],\n\t*run() {\n\t\treturn ["first note"];\n\t},\n});\n\nexport const Notes = defineModule({ name: "notes", operations: [List] });\n',
};
