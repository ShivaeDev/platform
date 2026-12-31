import { expect } from "@effect/vitest";
import { outcomes } from "#server/outcomes.ts";
import { attempt } from "#test/attempt.ts";
import { bakery, DEFAULT_STEP_BUDGET, hasBowls, hasDough, keepsSourdough, ovenIsLit, ovenIsOverfired, ovenSmokes } from "#test/bakery.ts";
import { report } from "#test/failureReport.ts";
import { mill } from "#test/mill.ts";
import { unattendedMill } from "#test/unattendedMill.ts";

bakery.it(
	"steps the engine until the condition holds and tells each step after the lines before it",
	[ovenIsLit()],
	function* ({ baker, oven, story }) {
		yield* oven.bakesEverything(0);
		expect(oven.minutes()).toBe(0);
		baker.kneads(2);

		yield* oven.bakesEverything();

		expect(oven.minutes()).toBe(2);
		expect(story.lines).toStrictEqual([
			"the oven is lit",
			"oven bakes everything 0",
			"baker kneads 2",
			"1m a loaf comes out of the oven",
			"2m a loaf comes out of the oven",
		]);
	},
);

bakery.it("stops at a broken engine even when the condition holds", [ovenIsLit(), ovenSmokes()], function* ({ oven }) {
	expect(yield* attempt(oven.bakesEverything())).toBe(
		report(
			"died: the bakery broke after 0 steps: the oven fills the bakery with smoke",
			"help: run.failed in the bakery story kit reports a state the bakery cannot recover from. The story printed with this",
			"      failure shows the setup and steps that led here.",
		),
	);
});

bakery.it(
	"stops at the steps the call allows, then at the steps the kit allows, with the kit's diagnosis",
	[ovenIsLit(), hasBowls(2), keepsSourdough(), hasDough(1)],
	function* ({ oven }) {
		yield* outcomes([
			[
				"the call's steps",
				() => attempt(oven.bakesEverything(12)),
				report(
					"died: the bakery ran 12 steps and never reached what runUntil waits for: 1 balls of dough still wait after 12 minutes: the",
					"  sourdough starter never runs out",
					"help: either the bakery never gets there, so check the setup and the engine, or it needs more steps, so pass a larger",
					"      maxSteps to runUntil.",
				),
			],
			["minutes", () => oven.minutes(), 12],
			["the kit's steps", () => attempt(oven.bakesEverything()), expect.stringContaining(`the bakery ran ${DEFAULT_STEP_BUDGET} steps`)],
		]);
	},
);

bakery.it("keeps a step's typed failure in the error channel", [ovenIsLit(), ovenIsOverfired(), hasDough(2)], function* ({ oven }) {
	expect(yield* attempt(oven.bakesEverything())).toBe('failed with BurntLoaf {"minute":1}');
});

mill.it("says what to add when the kit has no run hooks", [], function* ({ miller }) {
	expect(yield* attempt(miller.waitsForWind())).toBe(
		report(
			"died: the mill story kit has no run hooks, so runUntil cannot step the mill",
			"help: give the mill story kit run: { maxSteps, step }, where step advances the mill by one step.",
		),
	);
});

unattendedMill.it("steps a kit without failed and diagnose, and explains its exhausted steps", [], function* ({ miller, story }) {
	expect(yield* attempt(miller.waitsForWind(3))).toMatch(/^died: the mill ran 2 steps and never reached what runUntil waits for\nhelp: either/u);
	expect(story.lines).toStrictEqual(["the wind reaches 1", "the wind reaches 2"]);
});
