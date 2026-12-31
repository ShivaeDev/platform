import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { ciWaitsForTypecheck, lintWaitsForKnip, runningQuality } from "#test/runningQuality.ts";
import { CLI_TIMEOUT } from "#testing/adapters/cli.ts";

runningQuality.it(
	"Ctrl-C stops quality lint and the tool it waits for, leaves no file behind and reports no error, and the next lint passes",
	[lintWaitsForKnip],
	function* ({ interrupted, interrupts, leftBehind, outcome, ownErrors, removes, runs, toolIsRunning }) {
		yield* outcomes([["Knip before", () => toolIsRunning(), true]]);

		yield* interrupts();

		yield* outcomes([
			["exit", () => interrupted(), "interrupted"],
			["Knip", () => toolIsRunning(), false],
			["files left behind", () => leftBehind(), []],
			["errors", () => ownErrors(), []],
		]);

		yield* removes("vitest.config.mjs");
		yield* runs("lint");

		yield* outcomes([["next lint", () => outcome(), "passed"]]);
	},
	CLI_TIMEOUT,
);

runningQuality.it(
	"Ctrl-C stops quality ci and its running step, without the tests or a summary of the step that failed",
	[ciWaitsForTypecheck],
	function* ({ interrupted, interrupts, ownErrors, reads, toolIsRunning }) {
		yield* interrupts();

		yield* outcomes([
			["exit", () => interrupted(), "interrupted"],
			["running step", () => toolIsRunning(), false],
			["steps that started", () => reads("steps.txt"), expect.not.stringContaining("test")],
			["errors", () => ownErrors(), []],
		]);
	},
	CLI_TIMEOUT,
);
