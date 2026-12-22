import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { CLI_ENVIRONMENT, checkout, cleanupHook, late, setupHook, twice, twoProjects } from "#test/fixtures.ts";
import { rerunStory } from "#test/rerunStory.ts";

const QUALITY_CI = 60_000;
const CHARGE = 'checkout > charges <EUR> & "tax"';

rerunStory.it(
	"when every failure recovers, quality ci --coverage passes, only what failed ran again, and the reports show one whole run with each recovery",
	[twoProjects(), checkout(), twice(), late(), setupHook(), cleanupHook()],
	function* (story) {
		yield* story.ciRuns("--reruns 2");

		yield* outcomes([
			["exit code", () => story.exitCode(), 0],
			[
				"tests run in each attempt",
				() => story.testsRun(),
				[
					[
						`|dom| checkout.spec.ts > ${CHARGE}`,
						"|dom| checkout.spec.ts > checkout > charges USD",
						"|dom| checkout.spec.ts > checkout > shows the total",
						`|unit| checkout.spec.ts > ${CHARGE}`,
						"|unit| checkout.spec.ts > checkout > charges USD",
						"|unit| checkout.spec.ts > checkout > shows the total",
						"|unit| cleanup.spec.ts > cart > closes",
						"|unit| twice.spec.ts > needs two reruns",
					],
					[
						`|unit| checkout.spec.ts > ${CHARGE}`,
						"|unit| cleanup.spec.ts > cart > closes",
						"|unit| late.spec.ts > loads late",
						"|unit| setup.spec.ts > cart > opens",
						"|unit| twice.spec.ts > needs two reruns",
					],
					["|unit| twice.spec.ts > needs two reruns"],
				],
			],
			["environment of each attempt", () => story.environmentSeen(), [CLI_ENVIRONMENT, CLI_ENVIRONMENT, CLI_ENVIRONMENT]],
			[
				"JUnit results",
				() => story.junitResults(),
				[
					`|dom| checkout.spec.ts ${CHARGE}: passed`,
					"|dom| checkout.spec.ts checkout > charges USD: passed",
					"|dom| checkout.spec.ts checkout > refunds: skipped",
					"|dom| checkout.spec.ts checkout > shows the total: passed",
					`|unit| checkout.spec.ts ${CHARGE}: passed`,
					"|unit| checkout.spec.ts checkout > charges USD: passed",
					"|unit| checkout.spec.ts checkout > refunds: skipped",
					"|unit| checkout.spec.ts checkout > shows the total: passed",
					"|unit| cleanup.spec.ts cart > closes: passed",
					"|unit| late.spec.ts loads late: passed",
					"|unit| setup.spec.ts cart > opens: passed",
					"|unit| twice.spec.ts needs two reruns: passed",
				],
			],
			[
				"flaky tests",
				() => story.flakyTests(),
				[
					{ attempts: 2, classname: "|unit| checkout.spec.ts", file: "checkout.spec.ts", messages: ["expected <2> to be 1"], name: CHARGE },
					{ attempts: 3, classname: "|unit| twice.spec.ts", messages: ["attempt 1 fails", "attempt 2 fails"], name: "needs two reruns" },
				],
			],
			["milliseconds of the flaky tests that JUnit does not count", () => story.timeMissingFromJunit(), [0, 0]],
			[
				"job summary",
				() => story.jobSummary(),
				[
					`- Flaky: |unit| checkout.spec.ts — ${CHARGE}`,
					"- Flaky: |unit| cleanup.spec.ts — hook failure",
					"- Flaky: |unit| late.spec.ts — collection failure",
					"- Flaky: |unit| setup.spec.ts — hook failure",
					"- Flaky: |unit| twice.spec.ts — needs two reruns",
				],
			],
			["functions covered in any attempt", () => story.coveredFunctions(), ["charge", "total"]],
			["reports", () => story.reports(), ["coverage/lcov.info", "test-results/flaky-tests.json", "test-results/tests.junit.xml"]],
		]);
	},
	QUALITY_CI,
);
