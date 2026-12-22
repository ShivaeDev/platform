import { expect } from "vitest";
import { outcomes } from "#server/outcomes.ts";
import { storyRunner } from "#test/storyRunner.ts";

const VARIANTS = ["plain", "fails", "only", "skip", "runIf met", "runIf unmet"];

storyRunner.it("skips every story of a disabled kit, the focused one included", [], function* ({ results, run }) {
	yield* run("disabledStories");

	expect(yield* results()).toStrictEqual([
		...VARIANTS.map((variant) => `Bakery Story: ${variant}: skipped`),
		"stderr: bakery skipped: set BAKERY_OVEN to bake\n",
	]);
});

storyRunner.it("skips a story of a kit that extends a disabled kit without running its setup", [], function* ({ lifetime, results, run }) {
	yield* run("composedDisabledStories");

	yield* outcomes([
		["results", () => results(), ["Bakery Story: joins a disabled bakery: skipped", "stderr: bakery skipped: set BAKERY_OVEN to bake\n"]],
		["what ran", () => lifetime(), []],
	]);
});

storyRunner.it("never acquires a disabled kit's layer or runs its around, creation, traits or bodies", [], function* ({ lifetime, run }) {
	yield* run("disabledStories");

	expect(yield* lifetime()).toStrictEqual([]);
});

for (const [variant, outcome] of [
	["plain", "passed"],
	["fails", "passed"],
	["runIf met", "passed"],
] as const) {
	storyRunner.it(
		`runs the setup and body of an enabled kit's ${variant} story and reports it ${outcome}`,
		[],
		function* ({ lifetime, outcome: outcomeOf, runStory }) {
			yield* runStory("enabledStories", `Bakery Story: ${variant}`);

			yield* outcomes([
				["outcome", () => outcomeOf(), outcome],
				["what ran", () => lifetime(), ["layer", "around", "create", "trait", "body"]],
			]);
		},
	);
}

for (const variant of ["skip"]) {
	storyRunner.it(`skips an enabled kit's ${variant} story without running its setup`, [], function* ({ lifetime, outcome, runStory }) {
		yield* runStory("enabledStories", `Bakery Story: ${variant}`);

		yield* outcomes([
			["outcome", () => outcome(), "skipped"],
			["what ran", () => lifetime(), []],
		]);
	});
}

storyRunner.it(
	"skips an enabled kit's story whose runIf requirement is unmet without running its setup, and names what it needs",
	[],
	function* ({ lifetime, outcome, runStory, stderrLines }) {
		yield* runStory("enabledStories", "Bakery Story: runIf unmet");

		yield* outcomes([
			["outcome", () => outcome(), "skipped"],
			["what ran", () => lifetime(), []],
			["notices", () => stderrLines(), ["Bakery Story: runIf unmet skipped: set BAKERY_OVEN to bake"]],
		]);
	},
);

storyRunner.it("runs only the focused story of an enabled kit", [], function* ({ results, run }) {
	yield* run("onlyStories", { allowOnly: true });

	expect(yield* results()).toStrictEqual(["Bakery Story: focused: passed", "Bakery Story: plain: skipped"]);
});
