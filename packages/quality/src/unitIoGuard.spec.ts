import { unitFiles, vitestProjectsStory } from "#test/vitestProjectsStory.ts";
import { assertThat } from "#testing/assertThat.ts";

const UNIT = "src/orders.unit.test.ts";

const refused = [
	["reads a file", 'readFileSync("package.json")', "node:fs.readFileSync"],
	["reads a file asynchronously", 'await readFile("package.json")', "node:fs/promises.readFile"],
	["opens a socket", "net.createServer()", "node:net.createServer"],
	["serves HTTP", "http.createServer()", "node:http.createServer"],
	["serves HTTPS", "https.createServer()", "node:https.createServer"],
	["starts a process", 'spawnSync("true")', "node:child_process.spawnSync"],
	["starts a worker", 'new Worker("", { eval: true })', "node:worker_threads.Worker"],
	["fetches", 'await fetch("data:text/plain,hello")', "fetch"],
	["calls a package that reads a file", "readSettings()", "node:fs.readFileSync"],
] as const;

const allowed = [
	["calls its pure module", "total([1, 2])"],
	["parses an address", 'isIP("10.0.0.2") + new BlockList().check("10.0.0.2")'],
] as const;

const IMPORTS = [
	'import { spawnSync } from "node:child_process";',
	'import { readFileSync } from "node:fs";',
	'import { readFile } from "node:fs/promises";',
	'import http from "node:http";',
	'import https from "node:https";',
	'import net, { BlockList, isIP } from "node:net";',
	'import { Worker } from "node:worker_threads";',
	'import { readSettings } from "settings";',
	'import { it } from "vitest";',
	'import { total } from "./orders.ts";',
];

vitestProjectsStory.it(
	"every I/O call of a unit test fails with the file and the call, also through a package or while its module loads; pure calls run",
	[
		unitFiles(
			[
				{ content: "export const total = (amounts: readonly number[]) => amounts.length;\n", path: "src/orders.ts" },
				{
					content: [...IMPORTS, ...[...refused, ...allowed].map(([title, call]) => `it("${title}", async () => { ${call}; });`)].join("\n"),
					path: UNIT,
				},
				{ content: 'import { readFileSync } from "node:fs";\nreadFileSync("package.json");\n', path: "src/settings.unit.test.ts" },
				{ content: '{"name":"settings","type":"module","exports":"./index.js"}', path: "node_modules/settings/package.json" },
				{
					content: 'import { readFileSync } from "node:fs";\nexport const readSettings = () => readFileSync("package.json");\n',
					path: "node_modules/settings/index.js",
				},
				{ content: '{"type":"module"}', path: "package.json" },
			],
			"unit tests that make every kind of I/O call beside pure ones",
		),
	],
	function* ({ answers, runsTests }) {
		yield* runsTests();

		yield* assertThat(yield* answers(), (actual) =>
			actual.toEqual({
				...Object.fromEntries(refused.map(([title, , call]) => [title, `${UNIT} cannot call ${call}`])),
				...Object.fromEntries(allowed.map(([title]) => [title, "passed"])),
				"passes": "passed",
				"src/settings.unit.test.ts": "src/settings.unit.test.ts cannot call node:fs.readFileSync",
			}),
		);
	},
);
