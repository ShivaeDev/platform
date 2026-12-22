import { expect } from "vitest";
import { outcomes } from "#server/outcomes.ts";
import { storyRunner } from "#test/storyRunner.ts";

const STORIES = ["Bakery Story: bakes bread", "Bakery Story: bakes rolls", "Village Story: joins the bakery"];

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

storyRunner.it(
	"without the PostgreSQL URL a kit and the kit that extends it skip on a computer and name the variable",
	[],
	function* ({ lifetime, run, stderrLines, storyStates }) {
		yield* run("requiredStories", { variables: { "CI": "" } });

		yield* outcomes([
			["stories", () => storyStates(), STORIES.map((name) => `${name}: skipped`)],
			[
				"notices",
				() => stderrLines(),
				[
					"bakery skipped: set BAKERY_TEST_DATABASE_URL to run it against PostgreSQL",
					"village skipped: set BAKERY_TEST_DATABASE_URL to run it against PostgreSQL",
				],
			],
			["what ran", () => lifetime(), []],
		]);
	},
);

storyRunner.it("without the PostgreSQL URL CI fails and does not skip", [], function* ({ results, run }) {
	yield* run("requiredStories", { variables: { "CI": "true" } });

	expect(yield* results()).toStrictEqual([
		"module error: PostgreSQL kit not run in CI: set BAKERY_TEST_DATABASE_URL to run it against PostgreSQL. CI never skips it, because a skipped test proves nothing.",
	]);
});

storyRunner.it("with the PostgreSQL URL the kit runs in CI and says nothing", [], function* ({ results, run }) {
	yield* run("requiredStories", { variables: { "BAKERY_TEST_DATABASE_URL": "postgresql://database.example/bakery_test", "CI": "true" } });

	expect(yield* results()).toStrictEqual(STORIES.map((name) => `${name}: passed`));
});
