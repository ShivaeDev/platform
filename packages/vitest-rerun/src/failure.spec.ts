import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import {
	breaksInRerun,
	broken,
	brokenHook,
	callerSets,
	crash,
	flaky,
	globalSetupFailsOnce,
	inCi,
	renamed,
	skippedByRerun,
	staleReports,
	unhandledInRerun,
} from "#test/fixtures.ts";
import { rerunStory } from "#test/rerunStory.ts";

const DEVELOPER = { "NODE_COMPILE_CACHE": "compiled", "NODE_ENV": "production", "TEST": "false", "VITEST": "false" };

rerunStory.it(
	"a failure that no rerun repairs fails the run after the last rerun and keeps its message in the report, beside a recovery",
	[broken(), brokenHook(), breaksInRerun(), skippedByRerun()],
	function* ({ exitCode, flakyTests, jobSummary, junitResults, runs, testsRun }) {
		yield* runs("--reruns", "2");

		yield* outcomes([
			["exit code", () => exitCode(), 1],
			[
				"tests run in each attempt",
				() => testsRun(),
				[
					[
						"broken.spec.ts > stays broken",
						"cleanup.spec.ts > cart > closes",
						"skipped.spec.ts > recovers",
						"skipped.spec.ts > skipped suite > passes",
						"skipped.spec.ts > skipped test",
					],
					["broken.spec.ts > stays broken", "cleanup.spec.ts > cart > closes", "skipped.spec.ts > recovers", "skipped.spec.ts > skipped test"],
					["broken.spec.ts > stays broken", "cleanup.spec.ts > cart > closes", "skipped.spec.ts > recovers", "skipped.spec.ts > skipped test"],
				],
			],
			[
				"JUnit results",
				() => junitResults(),
				[
					"broken.spec.ts stays broken: broken in attempt 3",
					"cleanup.spec.ts cart > closes: breaks in the rerun",
					"setup.spec.ts cart > opens: skipped",
					"setup.spec.ts cart: beforeAll fails in attempt 3",
					"skipped.spec.ts recovers: passed",
					"skipped.spec.ts skipped suite > passes: passed",
					"skipped.spec.ts skipped suite: afterAll fails before it is skipped",
					"skipped.spec.ts skipped test: fails before it is skipped",
				],
			],
			["flaky tests", () => flakyTests(), [{ classname: "skipped.spec.ts", messages: ["fails once"], name: "recovers" }]],
			["job summary", () => jobSummary(), ["- Flaky: cleanup.spec.ts — hook failure", "- Flaky: skipped.spec.ts — recovers"]],
		]);
	},
);

rerunStory.it(
	"an unhandled error in the rerun fails the run without another rerun, although every test passed",
	[unhandledInRerun()],
	function* ({ exitCode, junitResults, runs, testsRun }) {
		yield* runs("--reruns", "2");

		yield* outcomes([
			["exit code", () => exitCode(), 1],
			["tests run in each attempt", () => testsRun(), [["unhandled.spec.ts > leaves an error"], ["unhandled.spec.ts > leaves an error"]]],
			[
				"JUnit results",
				() => junitResults(),
				["unhandled.spec.ts leaves an error: passed", "vitest unhandled errors Uncaught Exception: unhandled in the rerun: unhandled in the rerun"],
			],
		]);
	},
);

rerunStory.it(
	"a rerun that collects another test is refused, and the report of the attempt before it stays",
	[renamed(), flaky()],
	function* ({ exitCode, flakyTests, junitResults, printed, runs }) {
		yield* runs("--reruns", "2");

		yield* outcomes([
			["exit code", () => exitCode(), 1],
			[
				"message",
				() => printed(/^vitest-rerun: .*$/gmu),
				["vitest-rerun: The rerun of renamed.spec.ts did not collect the same tests as the attempt before it: title of attempt 2"],
			],
			[
				"JUnit results",
				() => junitResults(),
				["flaky.spec.ts passes: passed", "flaky.spec.ts recovers: fails once", "renamed.spec.ts title of attempt 1: fails once"],
			],
			["flaky tests", () => flakyTests(), "not written"],
		]);
	},
);

rerunStory.it(
	"without --reruns, a failed test runs once on a developer's machine, so the author gets one answer at once",
	[flaky()],
	function* ({ exitCode, runs, testsRun }) {
		yield* runs();

		yield* outcomes([
			["exit code", () => exitCode(), 1],
			["tests run in each attempt", () => testsRun(), [["flaky.spec.ts > passes", "flaky.spec.ts > recovers"]]],
		]);
	},
);

rerunStory.it("without --reruns, a failed test gets a second chance in CI", [inCi(), flaky()], function* ({ exitCode, runs, testsRun }) {
	yield* runs();

	yield* outcomes([
		["exit code", () => exitCode(), 0],
		["tests run in each attempt", () => testsRun(), [["flaky.spec.ts > passes", "flaky.spec.ts > recovers"], ["flaky.spec.ts > recovers"]]],
	]);
});

rerunStory.it(
	"a crashed worker fails the run, and nothing runs again",
	[inCi(), crash(), flaky()],
	function* ({ exitCode, printed, runs, testsRun }) {
		yield* runs();

		yield* outcomes([
			["exit code", () => exitCode(), 1],
			["message", () => printed(/Worker exited unexpectedly/gu), ["Worker exited unexpectedly"]],
			["tests run in each attempt", () => testsRun(), [["crash.spec.ts > crashes", "flaky.spec.ts > passes", "flaky.spec.ts > recovers"]]],
		]);
	},
);

rerunStory.it(
	"a global setup that fails fails the run, and nothing runs again",
	[inCi(), globalSetupFailsOnce(), flaky()],
	function* ({ exitCode, printed, runs, testsRun }) {
		yield* runs();

		yield* outcomes([
			["exit code", () => exitCode(), 1],
			["message", () => printed(/global setup fails once/gu), ["global setup fails once"]],
			["tests run in each attempt", () => testsRun(), [[]]],
		]);
	},
);

rerunStory.it(
	"a filter with a line runs that test alone in the caller's own environment and clears the reports of an earlier run",
	[callerSets(DEVELOPER), staleReports(), flaky()],
	function* ({ environmentSeen, exitCode, reports, runs, testsRun }) {
		yield* runs("flaky.spec.ts:6");

		yield* outcomes([
			["exit code", () => exitCode(), 0],
			["tests run in each attempt", () => testsRun(), [["flaky.spec.ts > passes"]]],
			["environment", () => environmentSeen(), [DEVELOPER]],
			["reports", () => reports(), ["test-results/tests.junit.xml"]],
		]);
	},
);

rerunStory.it(
	"a filter that matches no file and a rerun count that is not a whole number each fail the run and say so, and --help only prints the usage",
	[flaky()],
	function* ({ exitCode, printed, runs, testsRun }) {
		yield* runs("missing.spec.ts");

		yield* outcomes([
			["exit code", () => exitCode(), 1],
			["message", () => printed(/No test files found/u), ["No test files found"]],
		]);

		yield* runs("--reruns", "two");

		yield* outcomes([
			["exit code", () => exitCode(), 2],
			["message", () => printed(/^Usage: vitest-rerun \[--reruns <whole number>\]/u), ["Usage: vitest-rerun [--reruns <whole number>]"]],
			["tests run in each attempt", () => testsRun(), [[]]],
		]);

		yield* runs("--help");

		yield* outcomes([
			["exit code", () => exitCode(), 0],
			["message", () => printed(/^Usage: vitest-rerun \[--reruns <whole number>\]/u), ["Usage: vitest-rerun [--reruns <whole number>]"]],
			["tests run in each attempt", () => testsRun(), [[]]],
		]);
	},
);
