import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { vitestRun } from "#test/vitestRun.ts";

const RELEASES = ["released the body's resource", "released the harness's resource", "released the wrapper's resource"];

vitestRun.it(
	"a test releases the body's resource, then the harness's, then the wrapper's, whether the body succeeds, fails or times out",
	[],
	function* ({ lifecycle, outcomesOf, runs }) {
		yield* runs("scopeFixture");

		yield* outcomes([
			[
				"outcomes",
				() => outcomesOf("a body"),
				["a body that succeeds: passed", "a body that fails: failed: the body failed", "a body that never finishes: failed: Test timed out in 25ms."],
			],
			["lifecycle", () => lifecycle(), [...RELEASES, ...RELEASES, ...RELEASES]],
		]);
	},
);

vitestRun.it(
	"a cleanup that never finishes fails its test with TestScopeCloseTimeout after 5 s, and the next test still runs",
	[],
	function* ({ errorNames, outcomesOf, runs, unhandledErrors }) {
		yield* runs("stuckCleanupFixture");

		yield* outcomes([
			[
				"outcomes",
				() => outcomesOf("a test"),
				[
					'a test whose cleanup never finishes: failed: Test timed out in 25ms. / Test scope "a test whose cleanup never finishes" did not close within 5000ms.',
					"a test after it: passed",
				],
			],
			["error names", () => errorNames("a test whose cleanup never finishes"), ["TestTimeoutError", "TestScopeCloseTimeout"]],
			["unhandled errors", () => unhandledErrors(), []],
		]);
	},
);

vitestRun.it("a test that fails and then runs out of time in its cleanup still says why it failed", [], function* ({ outcomesOf, runs }) {
	yield* runs("slowCleanupFixture");

	expect(yield* outcomesOf("")).toStrictEqual(["a test that fails before a slow cleanup: failed: Test timed out in 25ms. / the body failed"]);
});

vitestRun.it("a file's tests share one Layer, which closes before Vitest reports the file complete", [], function* ({ lifecycle, runs }) {
	yield* runs("sharedLayerFixture");

	expect(yield* lifecycle()).toStrictEqual([
		"the Layer opened its service",
		"the first test used the file's service",
		"the second test used the file's service",
		"the Layer closed its service",
	]);
});

vitestRun.it(
	"a file Layer that fails to start fails every test that needs it with its error, runs none of their bodies and releases what it acquired",
	[],
	function* ({ errorNames, lifecycle, outcomesOf, runs }) {
		yield* runs("startupFailureFixture");

		yield* outcomes([
			[
				"outcomes",
				() => outcomesOf("a"),
				[
					"a test of the worker: failed: database connection refused during worker startup",
					"a table test of the worker: failed: database connection refused during worker startup",
					"a test without the worker: passed",
				],
			],
			["ordinary test's error name", () => errorNames("a test of the worker"), ["StartupFailure"]],
			["table test's error name", () => errorNames("a table test of the worker"), ["StartupFailure"]],
			["lifecycle", () => lifecycle(), ["released the worker's connection", "the test without the worker ran"]],
		]);
	},
);

vitestRun.it(
	"a file Layer interrupted while it starts releases its connection before Vitest reports the file complete",
	[],
	function* ({ lifecycle, outcomesOf, runs, unhandledErrors }) {
		yield* runs("pendingLayerFixture");

		yield* outcomes([
			["outcome", () => outcomesOf("a test"), ["a test waiting for its file Layer: failed: Test timed out in 25ms."]],
			["lifecycle", () => lifecycle(), ["the Layer is waiting for startup", "the pending Layer released its connection"]],
			["unhandled errors", () => unhandledErrors(), []],
		]);
	},
);

vitestRun.it(
	"ordinary and table bodies share their harness's context and file Layer, and report a typed failure from a generator or an Effect",
	[],
	function* ({ errorNames, lifecycle, outcomesOf, runs }) {
		const refusals = ["ordinary generator refusal", "ordinary Effect refusal", "table generator refusal", "table Effect refusal"];

		yield* runs("registrationFixture");

		expect(yield* outcomesOf("")).toStrictEqual(refusals.map((name) => `${name}: failed: the shared worker refused the body`));
		for (const name of refusals) {
			expect(yield* errorNames(name), `the error name of ${name}`).toStrictEqual(["BodyFailure"]);
		}
		expect(yield* lifecycle()).toStrictEqual([
			"the shared worker starts",
			...refusals.flatMap((name) => [`${name}: one context`, `${name}: one worker`]),
			"released the shared worker",
		]);
	},
);
