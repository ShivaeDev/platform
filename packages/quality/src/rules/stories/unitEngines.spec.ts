import { storySpecs } from "#rules/stories/specs.ts";
import { markedLines } from "#test/markedLines.ts";
import { repositoryHas, ruleStory } from "#test/ruleStory.ts";
import { orders, ordersPackage, pureOrders, unitSpec } from "#test/unitFiles.ts";
import { assertThat } from "#testing/assertThat.ts";

const UNIT = "src/orders.unit.test.ts";

const KIT = "Drive the engine through the package's story kit in a story, or, if the code under test is pure,";

ruleStory.it(
	"tests/story-specs accepts a unit test of a pure function with its pure relative imports, JSON fixtures",
	[
		repositoryHas(
			ordersPackage,
			pureOrders,
			{ content: '{"amounts":[1,2]}', path: "src/test-support/amounts.json" },
			{ content: "export const amounts = [1, 2];", path: "src/test-support/amounts.ts" },
			unitSpec(
				[
					'import { expect, it } from "vitest";',
					'import data from "./test-support/amounts.json" with { type: "json" };',
					'import { amounts } from "./test-support/amounts.ts";',
					'import { total } from "./orders.ts";',
					'it("adds", () => { expect(total(amounts)).toEqual(total(data.amounts)); });',
				].join("\n"),
			),
		),
	],
	function* ({ check }) {
		yield* assertThat(yield* check(storySpecs), (actual) => actual.toEqual([]));
	},
);

const ENGINES = {
	content: `import type { Client } from "pg";
import { pick } from "lodash";
export type { SqlClient } from "effect/sql/SqlClient";
import { readFile } from "node:fs/promises"; // reported
import { it } from "@shivaedev/test/it.ts"; // reported
import { get } from "node:https"; // reported
import { HttpClient } from "effect/http"; // reported
import { NodeRuntime } from "@effect/platform-node"; // reported
import { spawn } from "child_process"; // reported
import { Worker } from "node:worker_threads"; // reported
import { PgClient } from "@effect/sql-pg"; // reported
import { orm } from "@prisma-next/sql-orm-client"; // reported
import { Pool } from "pg"; // reported
import { Window } from "happy-dom"; // reported
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts"; // reported
`,
	path: UNIT,
};

ruleStory.it(
	"tests/story-specs reports each engine a unit test imports and leaves types and other packages alone",
	[repositoryHas(ordersPackage, ENGINES)],
	function* ({ check, locations }) {
		yield* check(storySpecs);

		yield* assertThat(yield* locations(), (actual) => actual.toEqual(markedLines(ENGINES)));
	},
);

ruleStory.it(
	"tests/story-specs names the engine a unit test imports and asks to remove the import",
	[repositoryHas(ordersPackage, unitSpec('import { spawn } from "child_process";'))],
	function* ({ check, messages }) {
		yield* check(storySpecs);

		yield* assertThat(yield* messages(), (actual) =>
			actual.toEqual([
				`Is a unit test but reaches a process (node:child_process) through ${UNIT} -> node:child_process. A unit test reaches no engine, directly or through what it imports. ${KIT} remove that import from the .unit file.`,
			]),
		);
	},
);

const NET_IMPORTS = [
	{ content: 'import { BlockList, isIP as family, type Socket } from "node:net";', path: "src/addresses.unit.test.ts" },
	{ content: 'import net from "node:net"; // reported', path: "src/default.unit.test.ts" },
	{ content: 'const net = import("node:net"); // reported', path: "src/dynamic.unit.test.ts" },
	{ content: 'import * as net from "node:net"; // reported', path: "src/namespace.unit.test.ts" },
	{ content: 'import { BlockList, createServer } from "node:net"; // reported', path: "src/server.unit.test.ts" },
];

ruleStory.it(
	"tests/story-specs lets a unit test parse addresses with node:net and reports every import that can open a socket",
	[repositoryHas(ordersPackage, ...NET_IMPORTS)],
	function* ({ check, locations }) {
		yield* check(storySpecs);

		yield* assertThat(yield* locations(), (actual) => actual.toEqual(markedLines(...NET_IMPORTS)));
	},
);

const HTTP_IMPORTS = [
	{ content: 'import * as FetchHttpClient from "effect/http/FetchHttpClient"; // reported', path: "src/fetch.unit.test.ts" },
	{ content: 'import * as Http from "effect/http"; // reported', path: "src/namespace.unit.test.ts" },
	{ content: 'import { Headers, HttpRouter } from "effect/http"; // reported', path: "src/router.unit.test.ts" },
	{ content: 'import * as HttpStatus from "effect/http/HttpStatus";', path: "src/status.unit.test.ts" },
	{ content: 'import { Headers, HttpServerRequest, type HttpClient } from "effect/http";', path: "src/values.unit.test.ts" },
];

ruleStory.it(
	"tests/story-specs lets a unit test read HTTP values and reports every import that can send or serve a request",
	[repositoryHas(ordersPackage, ...HTTP_IMPORTS)],
	function* ({ check, locations }) {
		yield* check(storySpecs);

		yield* assertThat(yield* locations(), (actual) => actual.toEqual(markedLines(...HTTP_IMPORTS)));
	},
);

ruleStory.it(
	"tests/story-specs asks to split the module under test when it shares its module with I/O, naming the import chain",
	[
		repositoryHas(
			ordersPackage,
			orders,
			{ content: 'export { total } from "./orders.ts";', path: "src/checkout.ts" },
			unitSpec('import { total } from "./checkout.ts";'),
		),
	],
	function* ({ check }) {
		const findings = yield* check(storySpecs);

		yield* assertThat(findings, (actual) =>
			actual.toEqual([
				{
					file: UNIT,
					line: 1,
					message: `Is a unit test but reaches the file system (node:fs) through ${UNIT} -> src/checkout.ts -> src/orders.ts -> node:fs. A unit test reaches no engine, directly or through what it imports. ${KIT} split src/checkout.ts: move the pure code under test into its own module that reaches no engine, and test that module in the .unit file.`,
				},
			]),
		);
	},
);

ruleStory.it(
	"tests/story-specs asks a unit test for fixtures that reach no engine when its test-support fixture reads a file",
	[
		repositoryHas(
			ordersPackage,
			pureOrders,
			{
				content: 'import { readFileSync } from "node:fs";\nexport const amounts = JSON.parse(readFileSync("amounts.json", "utf8"));',
				path: "src/test-support/amounts.ts",
			},
			unitSpec('import { total } from "./orders.ts";\nimport { amounts } from "./test-support/amounts.ts";'),
		),
	],
	function* ({ check }) {
		const findings = yield* check(storySpecs);

		yield* assertThat(findings, (actual) =>
			actual.toEqual([
				{
					file: UNIT,
					line: 2,
					message: `Is a unit test but reaches the file system (node:fs) through ${UNIT} -> src/test-support/amounts.ts -> node:fs. A unit test reaches no engine, directly or through what it imports. ${KIT} give the .unit file fixtures from a test-support module that reaches no engine instead of src/test-support/amounts.ts.`,
				},
			]),
		);
	},
);

ruleStory.it(
	"tests/story-specs checks a unit test inside test-story itself",
	[
		repositoryHas(
			{ content: '{"name":"@shivaedev/test-story"}', path: "package.json" },
			{ content: 'import { spawn } from "node:child_process";', path: "src/runner.unit.spec.ts" },
		),
	],
	function* ({ check, locations }) {
		yield* check(storySpecs);

		yield* assertThat(yield* locations(), (actual) => actual.toEqual(["src/runner.unit.spec.ts:1"]));
	},
);
