import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { vitestRun } from "#test/vitestRun.ts";

vitestRun.it(
	"the fixture tester, it.effect and it.live each take fails, skip and runIf",
	[],
	function* ({ lifecycle, outcomesOf, runs, skipNotices }) {
		yield* runs("variantFixture");

		for (const tester of ["fixture", "it.effect", "it.live"]) {
			expect(yield* outcomesOf(tester)).toStrictEqual([
				`${tester} fails: passed`,
				`${tester} skip: skipped`,
				`${tester} runIf met: passed`,
				`${tester} runIf unmet: skipped`,
			]);
		}
		yield* outcomes([
			[
				"executed bodies",
				() => lifecycle(),
				["fixture fails", "fixture runIf met", "it.effect fails", "it.effect runIf met", "it.live fails", "it.live runIf met"],
			],
			[
				"skip notices",
				() => skipNotices(),
				[
					"fixture runIf unmet skipped: set VARIANT_TEST_URL to run it",
					"it.effect runIf unmet skipped: set VARIANT_TEST_URL to run it",
					"it.live runIf unmet skipped: set VARIANT_TEST_URL to run it",
				],
			],
		]);
	},
);

vitestRun.it("only leaves the file's other tests out on the fixture tester, it.effect and it.live", [], function* ({ lifecycle, runs }) {
	yield* runs("onlyFixture");

	expect(yield* lifecycle()).toStrictEqual(["fixture only", "it.effect only", "it.live only"]);
});

vitestRun.it("each gives every case its own run and closes it before the next case", [], function* ({ lifecycle, runs }) {
	yield* runs("tableFixture");

	expect(yield* lifecycle()).toStrictEqual(
		["fixture", "it.effect", "it.live"].flatMap((tester) =>
			["alpha", "beta"].flatMap((item) => [`${tester} received ${item}`, `released ${tester}'s ${item}`]),
		),
	);
});

vitestRun.it("each test captures its console output from empty, on either clock", [], function* ({ lifecycle, runs }) {
	yield* runs("consoleFixture");

	expect(yield* lifecycle()).toStrictEqual(
		["live", "test"].flatMap((clock) => [
			`first on the ${clock} clock starts with []`,
			`first on the ${clock} clock captures ["first's output"]`,
			`next on the ${clock} clock starts with []`,
			`next on the ${clock} clock captures ["next's output"]`,
		]),
	);
});

vitestRun.it("a nested run reports a rejection that escaped a body that passed", [], function* ({ outcomesOf, runs, unhandledErrors }) {
	yield* runs("unhandledFixture");

	yield* outcomes([
		["body", () => outcomesOf("a body"), ["a body with an unhandled rejection: passed"]],
		["unhandled errors", () => unhandledErrors(), [expect.objectContaining({ message: "a rejection escaped the body" })]],
	]);
});
