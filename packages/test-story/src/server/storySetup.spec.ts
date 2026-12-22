import { expect } from "vitest";
import { outcomes } from "#server/outcomes.ts";
import { bakery, hasBowls, hasDough, hasFlourDelivered, ovenIsLit } from "#test/bakery.ts";
import { report } from "#test/failureReport.ts";
import { storyRunner } from "#test/storyRunner.ts";

const HELP = [
	"help: a trait throws when the bakery it asks for cannot exist. Give the test traits that fit together, or fix the trait",
	"      in the bakery story kit if this bakery should be possible.",
];

bakery.it(
	"traits run stage by stage and are told in the order the test names them",
	[hasDough(6), bakery.traits(ovenIsLit(), hasBowls(2)), hasFlourDelivered(2)],
	({ pantry, story }) => {
		expect(pantry.dough()).toBe(6);
		expect(pantry.flour()).toBe(2);
		expect(story.lines).toStrictEqual([
			"the baker has 6 balls of dough",
			"the oven is lit",
			"the bakery has 2 bowls",
			"the supplier has delivered 2 sacks of flour",
		]);
	},
);

storyRunner.it(
	"a trait that cannot set up the engine is refused with its line, its error and what to change",
	[],
	function* ({ cause, message, run }) {
		yield* run("refusingStories");

		yield* outcomes([
			[
				"throws",
				() => message("Bakery Story: asks for more dough than its bowl holds"),
				report('the trait "the baker has 4 balls of dough" refused to set up the bakery: the bowls hold only 3', ...HELP),
			],
			["the cause of the refusal", () => cause("Bakery Story: asks for more dough than its bowl holds"), "the bowls hold only 3"],
			[
				"fails with a tagged error",
				() => message("Bakery Story: asks the supplier for more flour than it delivers"),
				report(
					'the trait "the supplier has delivered 9 sacks of flour" refused to set up the bakery: SupplierShort: the supplier',
					"  delivers at most 5 sacks",
					...HELP,
				),
			],
			[
				"fails with a string",
				() => message("Bakery Story: waits for flour from a mill that fails with a string"),
				report('the trait "the mill has sent flour" refused to set up the bakery: the mill is closed', ...HELP),
			],
			[
				"fails with a plain object",
				() => message("Bakery Story: waits for oats from a mill that fails with a plain object"),
				report('the trait "the mill has sent oats" refused to set up the bakery: {"mill":"closed","sacks":0}', ...HELP),
			],
			[
				"fails with a tagged error without a message",
				() => message("Bakery Story: waits for rye from a mill that fails with a tagged error that has fields"),
				report('the trait "the mill has sent rye" refused to set up the bakery: MillClosed {"until":"Monday"}', ...HELP),
			],
			[
				"dies",
				() => message("Bakery Story: bakes with yeast that dies"),
				report('the trait "the yeast has spoiled" refused to set up the bakery: the dough will not rise', ...HELP),
			],
			["is interrupted", () => message("Bakery Story: loses its baker to an interruption"), "All fibers interrupted without error"],
			["an after hook fails", () => message("Bakery Story: has a kitchen whose after hook finds no bowls"), "NoBowls"],
		]);
	},
);
