import { appendFileSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { DateTime, Effect } from "effect";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { runVitest, type VitestRunResult } from "#adapters/runVitest.ts";
import { LIFECYCLE_LOG } from "#test/lifecycleLog.ts";

const COMPLETE = "Vitest reported the file complete";

type Fixture =
	| "consoleFixture"
	| "onlyFixture"
	| "pendingLayerFixture"
	| "registrationFixture"
	| "scopeFixture"
	| "sharedLayerFixture"
	| "slowCleanupFixture"
	| "startupFailureFixture"
	| "stuckCleanupFixture"
	| "tableFixture"
	| "unhandledFixture"
	| "variantFixture";

type VitestTest = VitestRunResult["tests"][number];

interface VitestRun {
	lifecycle: readonly string[];
	readonly log: string;
	stderrLines: readonly string[];
	tests: readonly VitestTest[];
	unhandledErrors: readonly unknown[];
}

function outcomeOf({ errors, name, state }: VitestTest): string {
	return `${name}: ${state === "failed" ? `failed: ${errors.map((error) => error.split("\n")[0]).join(" / ")}` : state}`;
}

export const vitestRun = storyKit({
	// Vitest signals completion through promises, so this kit does not need tracked clock wakes.
	clock: DateTime.makeUnsafe(0),
	*create() {
		const directory = yield* Effect.acquireRelease(
			Effect.sync(() => mkdtempSync(join(tmpdir(), "test-vitest-run-"))),
			(path) => Effect.sync(() => rmSync(path, { force: true, recursive: true })),
		);
		const run: VitestRun = { lifecycle: [], log: join(directory, "lifecycle.log"), stderrLines: [], tests: [], unhandledErrors: [] };
		return run;
	},
	inspect: ({ tests }) => tests.map(outcomeOf),
	name: "Vitest run",
	stages: [],
	verbs: (run, story) => ({
		errorNames: (name: string) => Effect.sync(() => run.tests.find((test) => test.name === name)?.errorNames),
		lifecycle: () => Effect.sync(() => run.lifecycle),
		outcomesOf: (start: string) => Effect.sync(() => run.tests.filter(({ name }) => name.startsWith(start)).map(outcomeOf)),
		runs: Effect.fnUntraced(function* (fixture: Fixture) {
			story.tell(`Vitest runs ${fixture}`);
			const result = yield* runVitest({
				allowOnly: true,
				env: { [LIFECYCLE_LOG]: run.log },
				include: `src/test-support/${fixture}.ts`,
				reporter: { onTestModuleEnd: () => appendFileSync(run.log, `${COMPLETE}\n`) },
				root: fileURLToPath(new URL("../..", import.meta.url)),
			});
			if (result.moduleErrors.length > 0) {
				throw new Error(`The fixture ${fixture} did not load: ${result.moduleErrors.join("\n")}`);
			}
			const events = readFileSync(run.log, "utf8").split("\n");
			// An event after the file's completion is missing here, so a late release fails its story.
			run.lifecycle = events.slice(0, events.indexOf(COMPLETE));
			run.stderrLines = result.stderrLines;
			run.tests = result.tests;
			run.unhandledErrors = result.unhandledErrors;
		}),
		skipNotices: () => Effect.sync(() => run.stderrLines.filter((line) => line.includes(" skipped: "))),
		unhandledErrors: () => Effect.sync(() => run.unhandledErrors),
	}),
});
