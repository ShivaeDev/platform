import { processStarts } from "#rules/effect/processStarts.ts";
import { repositoryHas, ruleStory } from "#test/ruleStory.ts";
import { assertThat } from "#testing/assertThat.ts";

const REPAIR =
	"Run it with runCommand or commandOutput from @shivaedev/command/runCommand.ts, or startCommand when the caller works or sends signals while the child runs; inherit and interactive share the terminal. A long-lived child, such as a server, a watcher or a supervised worker, runs through startCommand too and reads its stdout and stderr line streams while it runs.";

const rejected = [
	{
		code: 'import { ChildProcess, ChildProcessSpawner } from "effect/process";\n',
		name: "ChildProcess from effect/process",
		what: "ChildProcess from effect/process",
	},
	{
		code: 'import * as Process from "effect/unstable/process";\nexport const git = Process.ChildProcess.make("git", []);\n',
		name: "a namespace import of effect/unstable/process",
		what: "ChildProcess from effect/unstable/process",
	},
	{ code: 'import * as ChildProcess from "effect/process/ChildProcess";\n', name: "the ChildProcess module", what: "effect/process/ChildProcess" },
	{ code: 'import { spawn } from "node:child_process";\n', name: "spawn from node:child_process", what: "node:child_process" },
	{ code: 'import "child_process";\n', name: "a side-effect import of child_process", what: "child_process" },
	{ code: 'export { execFile } from "node:child_process";\n', name: "a re-export of node:child_process", what: "node:child_process" },
	{ code: 'export const load = () => import("node:child_process");\n', name: "a dynamic import of node:child_process", what: "node:child_process" },
	{ code: 'const { spawnSync } = require("child_process");\n', name: "a require of child_process", what: "child_process" },
] as const;

for (const { code, name, what } of rejected) {
	ruleStory.it(`effect/process-starts reports ${name}`, [repositoryHas({ content: code, path: "src/run.ts" })], function* ({ check, messages }) {
		yield* check(processStarts);

		yield* assertThat(yield* messages(), (actual) => actual.toEqual([`This module starts a child process itself through ${what}. ${REPAIR}`]));
	});
}

ruleStory.it(
	"effect/process-starts reports a library adapter that starts its own child",
	[
		repositoryHas({
			content: 'import { spawn } from "node:child_process";\nexport const start = () => spawn("tool");\n',
			path: "src/adapters/tool.ts",
		}),
	],
	function* ({ check, locations }) {
		yield* check(processStarts);

		yield* assertThat(yield* locations(), (actual) => actual.toEqual(["src/adapters/tool.ts:1"]));
	},
);

ruleStory.it(
	"effect/process-starts reports a test-support kit that starts its own child",
	[
		repositoryHas({
			content: 'import { spawnSync } from "node:child_process";\nexport const run = () => spawnSync("tool");\n',
			path: "src/test-support/tool.ts",
		}),
	],
	function* ({ check, locations }) {
		yield* check(processStarts);

		yield* assertThat(yield* locations(), (actual) => actual.toEqual(["src/test-support/tool.ts:1"]));
	},
);

const accepted = [
	{ code: 'import { ChildProcessSpawner } from "effect/process";\n', name: "ChildProcessSpawner alone" },
	{ code: 'import type { ChildProcess } from "effect/process";\n', name: "a type-only import of ChildProcess" },
	{ code: 'import { type ChildProcess, ChildProcessSpawner } from "effect/process";\n', name: "an inline type import of ChildProcess" },
	{ code: 'import type { ChildProcess } from "node:child_process";\n', name: "a type-only import of node:child_process" },
	{ code: 'import { runCommand } from "@shivaedev/command/runCommand.ts";\n', name: "the command runner" },
	{ code: 'export const shim = `import { spawnSync } from "node:child_process";`;\n', name: "child_process inside a string" },
] as const;

for (const { code, name } of accepted) {
	ruleStory.it(`effect/process-starts accepts ${name}`, [repositoryHas({ content: code, path: "src/run.ts" })], function* ({ check, findings }) {
		yield* check(processStarts);

		yield* assertThat(yield* findings(), (actual) => actual.toEqual([]));
	});
}

for (const path of ["src/run.spec.ts", "src/run.test.ts", "vitest.config.ts"]) {
	ruleStory.it(
		`effect/process-starts leaves ${path} unchecked`,
		[repositoryHas({ content: 'import { spawnSync } from "node:child_process";\n', path })],
		function* ({ check, findings }) {
			yield* check(processStarts);

			yield* assertThat(yield* findings(), (actual) => actual.toEqual([]));
		},
	);
}
