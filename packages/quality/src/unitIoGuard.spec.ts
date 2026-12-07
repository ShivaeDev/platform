import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { pureOrders, unitSpec } from "#test/unitFiles.ts";
import { unitFiles, vitestProjectsStory } from "#test/vitestProjectsStory.ts";
import { assertThat, withMatchers } from "#testing/assertThat.ts";

const calls = [
	["node:fs.readFileSync", 'import { readFileSync } from "node:fs";', 'readFileSync("orders.json")'],
	["node:fs/promises.readFile", 'import { readFile } from "node:fs/promises";', 'await readFile("orders.json")'],
	["node:net.createConnection", 'import net from "node:net";', "net.createConnection(1)"],
	["node:http.request", 'import http from "node:http";', 'http.request("http://localhost:1")'],
	["node:https.get", 'import { get } from "node:https";', 'get("https://localhost:1")'],
	["node:child_process.spawnSync", 'import { spawnSync } from "node:child_process";', 'spawnSync("true")'],
	["node:worker_threads.Worker", 'import { Worker } from "node:worker_threads";', 'new Worker("./orders.js")'],
	["fetch", "", 'await fetch("https://localhost:1")'],
] as const;

for (const [call, imports, statement] of calls) {
	vitestProjectsStory.it(
		`a unit test that calls ${call} fails with an error naming the unit file and the call`,
		[
			unitFiles(
				[unitSpec(`${imports}\nimport { it } from "vitest";\nit("saves", async () => {\n\t${statement};\n});\n`)],
				`a unit test calls ${call}`,
			),
		],
		function* ({ output, result, runsTests }) {
			yield* runsTests();

			yield* withMatchers((expect) =>
				outcomes([
					["result", () => result(), "failed"],
					["error", () => output(), expect.stringContaining(`src/orders.unit.test.ts cannot call ${call};`)],
				]),
			);
		},
	);
}

vitestProjectsStory.it(
	"a unit test that imports its pure module passes under the guard",
	[
		unitFiles(
			[
				pureOrders,
				unitSpec(
					'import { expect, it } from "vitest";\nimport { total } from "./orders.ts";\nit("totals", () => {\n\texpect(total([1, 2])).toBe(3);\n});\n',
				),
			],
			"a unit test imports its pure orders module",
		),
	],
	function* ({ result, runsTests }) {
		yield* runsTests();

		yield* assertThat(yield* result(), (actual) => actual.toBe("passed"));
	},
);
