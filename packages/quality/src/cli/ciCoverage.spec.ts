import { expect } from "vitest";
import { failingTest, vitestProjectsStory } from "#test/vitestProjectsStory.ts";

vitestProjectsStory.it(
	"quality ci --coverage names a failed test's file in coverage/junit.xml",
	[failingTest],
	function* ({ failedTestFile, runsTestsWithCiCoverage }) {
		yield* runsTestsWithCiCoverage();

		expect(yield* failedTestFile()).toBe("failing.test.ts");
	},
);
