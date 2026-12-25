import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { cookbook, recipesWithSteps } from "#test/cookbook.ts";

const LASAGNE = recipesWithSteps("alice", { "Lasagne": ["bake", "layer"], "Ramen": ["simmer"] });

cookbook.it(
	"a deleted recipe is gone from every list, also from SQL that joins the table, and comes back with everything that hangs on it",
	[LASAGNE],
	function* ({ bringsBack, deletes, recentlyDeleted, recipesOf, stepsShown }) {
		yield* deletes("alice", "Lasagne");
		yield* outcomes([
			["her recipes", () => recipesOf("alice"), ["Ramen"]],
			["the steps", () => stepsShown(), ["Ramen: simmer"]],
			["recently deleted", () => recentlyDeleted("alice"), ["Lasagne, 1970-01-01"]],
			["bob's recently deleted", () => recentlyDeleted("bob"), []],
		]);

		expect(yield* bringsBack("alice", "Lasagne")).toStrictEqual(["Lasagne"]);

		yield* outcomes([
			["her recipes", () => recipesOf("alice"), ["Lasagne", "Ramen"]],
			["the steps", () => stepsShown(), ["Lasagne: bake", "Lasagne: layer", "Ramen: simmer"]],
			["recently deleted", () => recentlyDeleted("alice"), []],
		]);
	},
);

cookbook.it(
	"a deleted recipe can come back for 30 days, and then it and its steps are erased for good",
	[LASAGNE],
	function* ({ bringsBack, daysPass, deletes, recentlyDeleted, stepsStored }) {
		yield* deletes("alice", "Lasagne");
		yield* daysPass(29);
		yield* deletes("alice", "Ramen");
		yield* outcomes([["recently deleted, the newest first", () => recentlyDeleted("alice"), ["Ramen, 1970-01-30", "Lasagne, 1970-01-01"]]]);

		yield* daysPass(1);

		yield* outcomes([
			["Lasagne", () => bringsBack("alice", "Lasagne"), []],
			["recently deleted", () => recentlyDeleted("alice"), ["Ramen, 1970-01-30"]],
			["the steps in the database", () => stepsStored(), ["simmer"]],
		]);
	},
);

cookbook.it(
	"the name of a deleted recipe is free for a new one, and while the new one has it, the old one stays deleted",
	[LASAGNE],
	function* ({ addsRecipe, bringsBack, deletes, recentlyDeleted }) {
		yield* outcomes([["a second Lasagne", () => addsRecipe("alice", "Lasagne"), "failed with a unique violation (SQLSTATE 23505)"]]);

		yield* deletes("alice", "Lasagne");

		yield* outcomes([
			["a new Lasagne", () => addsRecipe("alice", "Lasagne"), "added"],
			["the old one", () => bringsBack("alice", "Lasagne"), "failed with a unique violation (SQLSTATE 23505)"],
			["recently deleted", () => recentlyDeleted("alice"), ["Lasagne, 1970-01-01"]],
		]);
	},
);

cookbook.it(
	"a screen with a cook's recipes and one with what the cook deleted both run again after a delete and after it is taken back",
	[LASAGNE],
	function* ({ screensThatFollow }) {
		yield* outcomes([
			["she deletes", () => screensThatFollow("alice", "delete", "Lasagne"), ["recently deleted", "recipes"]],
			["she takes it back", () => screensThatFollow("alice", "bring back", "Lasagne"), ["recently deleted", "recipes"]],
		]);
	},
);

cookbook.it(
	"a column that a later migration adds is there once the migration keeps the deleted rows again",
	[LASAGNE],
	function* ({ deletes, laterMigrationAddsShelf, shelves }) {
		yield* deletes("alice", "Lasagne");

		yield* laterMigrationAddsShelf();

		yield* outcomes([["the shelves", () => shelves(), [{ name: "Ramen", shelf: "top" }]]]);
	},
);

cookbook.it("a table whose rows could never be erased for good cannot keep deleted ones", [], function* ({ keepsDeletedCupboards }) {
	yield* outcomes([
		[
			"the migration",
			() => keepsDeletedCupboards(),
			"died with jars refers to cupboards without on delete cascade or set null, so a deleted row could never be erased for good",
		],
	]);
});
