import { expect } from "vitest";
import { outcomes } from "#server/outcomes.ts";
import { guide, LARGE_BAKERY, report, rerun, STORIES } from "#test/failureReport.ts";
import { storyRunner } from "#test/storyRunner.ts";

const LONG_NAME = "Mill Story: splits the rerun command when a long test name would carry it past the width of a terminal";

storyRunner.it(
	"a failed story prints its lines, the spec line where it stopped, its engine and the command that runs it again",
	[],
	function* ({ lastWrittenOrder, outcome, run }) {
		yield* run("failingStories");

		yield* outcomes([
			[
				"an assertion fails",
				() => outcome("Bakery Story: marks where an assertion stopped the story"),
				report(
					"loaves: expected 1 to be 2 // Object.is equality",
					"",
					...guide("bakery"),
					"  given  the oven is lit",
					"  given  the baker has 1 balls of dough",
					"         1m a loaf comes out of the oven",
					"✗        the test failed after the line above",
					`         at ${STORIES}:7:34`,
					"",
					"The bakery when the test failed:",
					'{"bowls":1,"capacity":3,"dough":0,"flour":0,"loaves":1,"minute":1,"orders":[],"ovenLit":true,"overfired":false,',
					'"smoking":false,"starter":false}',
					"",
					rerun("Bakery Story: marks where an assertion stopped the story"),
				),
			],
			[
				"a trait refuses",
				() => outcome("Bakery Story: marks the trait that refused"),
				report(
					'the trait "the baker has 4 balls of dough" refused to set up the bakery: the bowls hold only 3',
					"help: a trait throws when the bakery it asks for cannot exist. Give the test traits that fit together, or fix the trait",
					"      in the bakery story kit if this bakery should be possible.",
					"",
					...guide("bakery"),
					"  given  the oven is lit",
					"✗ given  the baker has 4 balls of dough",
					`         refused at ${STORIES}:10:57`,
					"  given  the bakery has 1 bowls",
					"",
					"The bakery when the test failed:",
					'{"bowls":1,"capacity":3,"dough":0,"flour":0,"loaves":0,"minute":0,"orders":[],"ovenLit":true,"overfired":false,',
					'"smoking":false,"starter":false}',
					"",
					rerun("Bakery Story: marks the trait that refused"),
				),
			],
			[
				"the engine breaks while it steps",
				() => outcome("Bakery Story: prints the story when the bakery breaks"),
				report(
					"the bakery broke after 0 steps: the oven is cold with 1 balls of dough waiting",
					"help: run.failed in the bakery story kit reports a state the bakery cannot recover from. The story printed with this",
					"      failure shows the setup and steps that led here.",
					"",
					...guide("bakery"),
					"  given  the baker has 1 balls of dough",
					"✗        the test failed after the line above",
					`         at ${STORIES}:13:14`,
					"",
					"The bakery when the test failed:",
					'{"bowls":1,"capacity":3,"dough":1,"flour":0,"loaves":0,"minute":0,"orders":[],"ovenLit":false,"overfired":false,',
					'"smoking":false,"starter":false}',
					"",
					rerun("Bakery Story: prints the story when the bakery breaks"),
				),
			],
			[
				"the engine is too large to print",
				() => outcome("Bakery Story: writes a bakery too large to print to a file"),
				report(
					"orders: expected [ …(60) ] to have a length of +0 but got 60",
					"",
					...guide("bakery"),
					"  given  the bakery has 60 orders",
					"✗        the test failed after the line above",
					`         at ${STORIES}:17:36`,
					"",
					"The bakery when the test failed is 2954 characters of JSON, too long to print here. Read it in",
					LARGE_BAKERY,
					"",
					rerun("Bakery Story: writes a bakery too large to print to a file"),
				),
			],
			["the last order in the file", () => lastWrittenOrder(), "order 60: a loaf of rye for the market stall"],
			[
				"a story with a long name fails before its first line",
				() => outcome(LONG_NAME),
				report(
					"sacks: expected +0 to be 1 // Object.is equality",
					"",
					...guide("mill"),
					"✗        the test failed before the story told a line",
					`         at ${STORIES}:21:27`,
					"",
					'The mill when the test failed: {"sacks":0,"sails":"furled"}',
					"",
					rerun(LONG_NAME),
				),
			],
		]);
	},
);

storyRunner.it("a kit without an inspect hook prints a short summary of its engine and asks for the hook", [], function* ({ outcome, run }) {
	yield* run("uninspectedStories");

	const failure = yield* outcome("Uninspected Mill Story: fails with services and large collections");
	expect(failure).toContain("expected 2 to be 3");
	expect(failure).toContain("the miller grinds 2 sacks");
	expect(failure).toContain("The uninspected mill when the test failed:\n{\n  context:");
	expect(failure).toContain("help: define an inspect hook");
	expect(failure).toContain("Rerun: vitest run");
	expect(failure.length).toBeLessThan(3500);
});
