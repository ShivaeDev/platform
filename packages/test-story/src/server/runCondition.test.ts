import { expect } from "vitest";
import { outcomes } from "#server/outcomes.ts";
import { storyRunner } from "#test/storyRunner.ts";

storyRunner.it(
	"a kit whose requirement is unmet skips every story, sets nothing up and says once what it needs",
	[],
	function* ({ lifetime, results, run }) {
		yield* run("disabledStories");

		yield* outcomes([
			[
				"results",
				() => results(),
				[
					...["plain", "fails", "only", "skip", "runIf met", "runIf unmet"].map((variant) => `Bakery Story: ${variant}: skipped`),
					"stderr: bakery skipped: set BAKERY_OVEN to bake\n",
				],
			],
			["what ran", () => lifetime(), []],
		]);
	},
);

storyRunner.it("a kit whose requirement is met skips only the stories that ask for it", [], function* ({ lifetime, results, run }) {
	yield* run("enabledStories");

	const story = ["around", "create", "trait", "body"];
	yield* outcomes([
		[
			"results",
			() => results(),
			[
				"Bakery Story: plain: passed",
				"Bakery Story: fails: passed",
				"Bakery Story: skip: skipped",
				"Bakery Story: runIf met: passed",
				"Bakery Story: runIf unmet: skipped",
				"stderr: Bakery Story: runIf unmet skipped: set BAKERY_OVEN to bake\n",
			],
		],
		["what ran", () => lifetime(), ["layer", ...story, ...story, ...story]],
	]);
});

storyRunner.it("it.only runs the focused story alone", [], function* ({ results, run }) {
	yield* run("onlyStories", { allowOnly: true });

	expect(yield* results()).toStrictEqual(["Bakery Story: focused: passed", "Bakery Story: plain: skipped"]);
});
