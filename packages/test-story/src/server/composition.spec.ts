import { expect } from "vitest";
import { outcomes } from "#server/outcomes.ts";
import { hasDough, ovenIsLit } from "#test/bakery.ts";
import { market, village } from "#test/market.ts";
import { sailsAreTurning } from "#test/mill.ts";
import { loafOrdered } from "#test/orders.ts";
import { flourInStock } from "#test/stock.ts";
import { storyRunner } from "#test/storyRunner.ts";

market.it(
	"a kit that extends two kits has the layers, traits and verbs of both and the clock of the first that names one",
	[loafOrdered, flourInStock],
	function* ({ orders, stock, story }) {
		yield* outcomes([
			["stock", () => stock.read(), "rye flour"],
			["order", () => orders.read(), "a loaf of rye"],
			["clock", () => stock.clock(), "the pinned clock"],
		]);
		expect(story.lines).toStrictEqual(["a loaf is ordered", "flour is in stock", "read the stock", "read the order"]);
	},
);

village.it(
	"a kit that extends a stepped kit and a plain kit steps the engine of the stepped kit",
	[sailsAreTurning(), ovenIsLit(), hasDough(2)],
	function* ({ miller, oven, sacks, sails }) {
		miller.grinds(3);
		yield* oven.bakesEverything();

		yield* outcomes([
			["sails", () => sails(), "turning"],
			["sacks", () => sacks(), 3],
			["loaves", () => oven.loaves(), 2],
		]);
	},
);

storyRunner.it(
	"extended kits open in order, close in reverse even when the story fails, and print both engines",
	[],
	function* ({ lifetime, outcome, run }) {
		yield* run("compositionStories");

		expect(yield* lifetime()).toStrictEqual([
			"stock around",
			"orders around",
			"stock create",
			"orders create",
			"stock trait",
			"stock after",
			"orders trait",
			"orders after",
			"orders after closed",
			"orders trait closed",
			"stock after closed",
			"stock trait closed",
			"orders create closed",
			"stock create closed",
			"orders around closed",
			"stock around closed",
		]);
		expect(yield* outcome("Village Story: fails after grinding sacks")).toContain('"mill":{"sacks":3,"sails":"furled"}');
	},
);
