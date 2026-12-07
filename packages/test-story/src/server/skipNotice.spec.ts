import { expect } from "vitest";
import { genreTags } from "#server/genreTags.ts";
import { outcomes } from "#server/outcomes.ts";
import { storyRunner } from "#test/storyRunner.ts";

const TAGS = { tags: genreTags("bakery", "village") };
const STORIES = ["Bakery Story: bakes bread", "Bakery Story: bakes rolls", "Village Story: joins the bakery"];

storyRunner.it(
	"a kit gated on an unset PostgreSQL URL prints one notice naming the kit and the variable, however many stories it declares",
	[],
	function* ({ lifetime, run, stderrLines, storyStates }) {
		yield* run("requiredStories", { ...TAGS, variables: { "CI": "" } });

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

storyRunner.it(
	"CI fails to collect a kit gated on an unset PostgreSQL URL instead of skipping it, with the same instruction",
	[],
	function* ({ results, run }) {
		yield* run("requiredStories", { ...TAGS, variables: { "CI": "true" } });

		expect(yield* results()).toStrictEqual([
			"module error: PostgreSQL kit not run in CI: set BAKERY_TEST_DATABASE_URL to run it against PostgreSQL. CI never skips it, because a skipped test proves nothing.",
		]);
	},
);

storyRunner.it("a kit whose PostgreSQL URL is set runs its stories without a notice, in CI too", [], function* ({ run, stderrLines, storyStates }) {
	yield* run("requiredStories", { ...TAGS, variables: { "BAKERY_TEST_DATABASE_URL": "postgresql://database.example/bakery_test", "CI": "true" } });

	yield* outcomes([
		["stories", () => storyStates(), STORIES.map((name) => `${name}: passed`)],
		["notices", () => stderrLines(), []],
	]);
});
