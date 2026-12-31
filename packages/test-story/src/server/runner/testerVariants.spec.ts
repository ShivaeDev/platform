import { expect } from "vitest";
import { outcomes } from "#server/outcomes.ts";
import { vitestRun } from "#test/runner/vitestRun.ts";

vitestRun.it("a tester takes fails, skip and runIf", [], function* ({ lifecycle, outcomesOf, runs, skipNotices }) {
	yield* runs("variantFixture");

	yield* outcomes([
		["outcomes", () => outcomesOf(""), ["fails: passed", "skip: skipped", "runIf met: passed", "runIf unmet: skipped"]],
		["executed bodies", () => lifecycle(), ["fails", "runIf met"]],
		["skip notices", () => skipNotices(), ["runIf unmet skipped: set VARIANT_TEST_URL to run it"]],
	]);
});

vitestRun.it("only leaves the file's other tests out", [], function* ({ lifecycle, runs }) {
	yield* runs("onlyFixture");

	expect(yield* lifecycle()).toStrictEqual(["only"]);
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
