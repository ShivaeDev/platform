import { effectBoundary } from "#rules/effect/boundary.ts";
import { repositoryShows, ruleStory } from "#test/ruleStory.ts";
import { withoutMarks } from "#testing/annotatedFiles.ts";
import { assertThat } from "#testing/assertThat.ts";

const RUNNER = `import { Effect } from "effect";
export const result = Effect.runSync(work); // reported: effect.Effect.runSync outside an entry point
`;

const RUNTIMES = `import { FiberHandle, FiberMap, FiberSet, ManagedRuntime, Runtime } from "effect";
import { makeRuntime as fiberRuntime } from "effect/FiberSet";

export const runtimes = [
	ManagedRuntime.make(layer), // reported: effect.ManagedRuntime.make outside an entry point
	Runtime.makeRunMain(start), // reported: effect.Runtime.makeRunMain outside an entry point
	FiberSet.makeRuntime(), // reported: effect.FiberSet.makeRuntime outside an entry point
	FiberSet.makeRuntimePromise(), // reported: effect.FiberSet.makeRuntimePromise outside an entry point
	FiberSet.runtime(), // reported: effect.FiberSet.runtime outside an entry point
	FiberSet.runtimePromise(), // reported: effect.FiberSet.runtimePromise outside an entry point
	FiberMap.makeRuntime(), // reported: effect.FiberMap.makeRuntime outside an entry point
	FiberMap.makeRuntimePromise(), // reported: effect.FiberMap.makeRuntimePromise outside an entry point
	FiberMap.runtime(), // reported: effect.FiberMap.runtime outside an entry point
	FiberMap.runtimePromise(), // reported: effect.FiberMap.runtimePromise outside an entry point
	FiberHandle.makeRuntime(), // reported: effect.FiberHandle.makeRuntime outside an entry point
	FiberHandle.makeRuntimePromise(), // reported: effect.FiberHandle.makeRuntimePromise outside an entry point
	FiberHandle.runtime(), // reported: effect.FiberHandle.runtime outside an entry point
	FiberHandle.runtimePromise(), // reported: effect.FiberHandle.runtimePromise outside an entry point
	fiberRuntime(), // reported: effect/FiberSet.makeRuntime outside an entry point
];
`;

const SHOP = {
	"src/adapters/runtimes.ts": withoutMarks({ runtimes: RUNTIMES })[0]?.content ?? "",
	"src/client/entry.tsx": `import { Effect } from "effect";
Effect.runSync(work);
throw new Error("missing"); // reported: throw statement
`,
	"src/hidden/curried.ts": `import * as NodeRuntime from "@effect/platform-node/NodeRuntime";
${RUNNER}export const start = NodeRuntime.runMain({ disableErrorReporting: true }); // reported: @effect/platform-node/NodeRuntime.runMain outside an entry point
`,
	"src/hidden/imported.ts": `import { runMain } from "@effect/platform-node/NodeRuntime";
${RUNNER}export const start = () => runMain(work); // reported: @effect/platform-node/NodeRuntime.runMain outside an entry point
`,
	"src/hidden/start.ts": `import * as NodeRuntime from "@effect/platform-node/NodeRuntime";
${RUNNER}export function start() {
	NodeRuntime.runMain(work); // reported: @effect/platform-node/NodeRuntime.runMain outside an entry point
}
`,
	"src/library.ts": `${RUNNER}const library = { runMain() {} };
library.runMain(work);
`,
	"src/load.ts": "export type Load = () => PromiseLike<string>;\n",
	"src/quoted.ts": `${RUNNER}const example = "fileURLToPath(import.meta.url) === process.argv[1]";\n`,
	"src/read.ts": `import type { Load } from "./load.ts";
export const read = (load: Load) => load; // reported: Promise-typed parameter (load)
`,
	"src/runtimes.ts": RUNTIMES,
	"src/started/argv.ts": `import { fileURLToPath } from "node:url";
import { Effect } from "effect";
if (fileURLToPath(import.meta.url) === process.argv[1]) {
	start();
}
export const result = Effect.runSync(work);
`,
	"src/started/main-module.ts": `import { Effect } from "effect";
if (import.meta.main) {
	start();
}
export const result = Effect.runSync(work);
`,
	"src/started/runMain.ts": `import { Effect } from "effect";
runMain(work);
export const result = Effect.runSync(work);
`,
	"src/started/runtime.ts": `import * as NodeRuntime from "@effect/platform-node/NodeRuntime";
import { Effect } from "effect";
NodeRuntime.runMain(work);
export const result = Effect.runSync(work);
`,
	"src/work.cjs": RUNNER,
	"src/work.cts": RUNNER,
	"src/work.mjs": RUNNER,
	"src/work.mts": RUNNER,
};

ruleStory.it(
	"effect/boundary accepts runners where a program starts, and reports every other runner, runtime constructor and hidden runMain, a Promise callback named in another module and an entry module's throw",
	[repositoryShows(SHOP)],
	function* ({ check, marked }) {
		yield* check(effectBoundary);

		yield* assertThat(yield* marked(), (actual) => actual.toEqual(SHOP));
	},
);
