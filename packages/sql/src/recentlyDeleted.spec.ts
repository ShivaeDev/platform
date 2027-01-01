import { DateTime, Effect } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { keepDeleted } from "#keepDeleted.ts";
import { cookbook, twoRecipes } from "#test/cookbook.ts";
import { BY_ID } from "#test/Generated.ts";
import { attempt } from "#test/outcome.ts";
import { inWords, listened } from "#test/records.ts";

const DAY_1 = DateTime.makeUnsafe(0);
const DAY_30 = DateTime.makeUnsafe("1970-01-30T00:00:00Z");
const ALICE = { where: { cook: "alice" } };
const lasagne = { cook: "alice", name: "Lasagne" };
const ramen = { cook: "alice", name: "Ramen" };
const TAKEN = "failed with unique violation (SQLSTATE 23505)";

cookbook.it(
	"a deleted recipe is gone from every list, also from SQL that joins the table, and comes back with everything that hangs on it",
	[twoRecipes],
	function* ({ recipes: { delete: remove, findMany, recentlyDeleted, restore }, sql }) {
		const steps = sql`select name, text from steps join recipes on id = recipe_id order by text`;

		yield* remove(lasagne);
		yield* outcomes([
			["her recipes", () => findMany(ALICE), [ramen]],
			["the steps", () => steps, [{ name: "Ramen", text: "simmer" }]],
			["recently deleted", () => recentlyDeleted(ALICE), [{ ...lasagne, deletedAt: DAY_1 }]],
			["bob's recently deleted", () => recentlyDeleted({ where: { cook: "bob" } }), []],
			["taken back", () => restore(lasagne), [lasagne]],
			["her recipes", () => findMany({ ...ALICE, orderBy: BY_ID }), [lasagne, ramen]],
			["the steps", () => steps, [{ text: "bake" }, { text: "layer" }, { text: "simmer" }]],
			["recently deleted", () => recentlyDeleted(ALICE), []],
		]);
	},
);

cookbook.it(
	"a deleted recipe can come back for 30 days, and then it and its steps are erased for good",
	[twoRecipes],
	function* ({ daysPass, recipes: { delete: remove, recentlyDeleted, restore }, sql }) {
		const deletedRamen = { ...ramen, deletedAt: DAY_30 };

		yield* remove(lasagne);
		yield* daysPass(29);
		yield* remove(ramen);
		yield* outcomes([["recently deleted, the newest first", () => recentlyDeleted(ALICE), [deletedRamen, { ...lasagne, deletedAt: DAY_1 }]]]);

		yield* daysPass(1);

		yield* outcomes([
			["Lasagne", () => restore(lasagne), []],
			["recently deleted", () => recentlyDeleted(ALICE), [deletedRamen]],
			["the steps in the database", () => sql`select text from steps`, [{ text: "simmer" }]],
		]);
	},
);

cookbook.it(
	"the name of a deleted recipe is free for a new one, and while the new one has it, the old one stays deleted",
	[twoRecipes],
	function* ({ recipes: { delete: remove, insert, recentlyDeleted, restore } }) {
		yield* outcomes([
			["a second Lasagne", () => attempt(insert(lasagne)), TAKEN],
			["Lasagne is deleted", () => remove(lasagne), undefined],
			["a new Lasagne", () => insert(lasagne), lasagne],
			["the old one", () => attempt(restore(lasagne)), TAKEN],
			["recently deleted", () => recentlyDeleted(ALICE), [lasagne]],
		]);
	},
);

cookbook.it(
	"a screen with a cook's recipes and one with what the cook deleted both run again after a delete and after it is taken back",
	[twoRecipes],
	function* ({ announced, recipes: { delete: remove, findMany, recentlyDeleted, restore } }) {
		yield* announced();
		const words = Effect.map(announced(), inWords);

		yield* outcomes([
			["her recipes listen on", () => listened(findMany(ALICE)), ['["bucket","recipes","cook","alice"]']],
			["the deleted ones listen on", () => listened(recentlyDeleted(ALICE)), ['["bucket","recipes","cook","alice"]']],
			["she deletes", () => Effect.andThen(remove(lasagne), words), expect.arrayContaining(['["bucket","recipes","cook","alice"]'])],
			["she takes it back", () => Effect.andThen(restore(lasagne), words), expect.arrayContaining(['["bucket","recipes","cook","alice"]'])],
		]);
	},
);

cookbook.it(
	"a column that a later migration adds is there once the migration keeps the deleted rows again",
	[twoRecipes],
	function* ({ recipes: { delete: remove }, sql }) {
		yield* remove(lasagne);

		yield* sql`alter table recipes_with_deleted add column shelf text not null default 'top'`;
		yield* keepDeleted("recipes");

		yield* outcomes([["the shelves", () => sql`select name, shelf from recipes`, [{ name: "Ramen", shelf: "top" }]]]);
	},
);

cookbook.it("a table whose rows could never be erased for good cannot keep deleted ones", [], function* ({ sql }) {
	yield* sql`create table cupboards (id integer primary key)`;
	yield* sql`create table jars (cupboard_id integer references cupboards (id))`;

	yield* outcomes([
		[
			"the migration",
			() => attempt(keepDeleted("cupboards")),
			"died with jars refers to cupboards without on delete cascade or set null, so a deleted row could never be erased for good",
		],
	]);
});

cookbook.it(
	"a repository that does not say it keeps deleted rows never stands in for the one that does",
	[twoRecipes],
	function* ({ forgetful, recipes }) {
		yield* recipes.delete(lasagne);
		expect(yield* recipes.restore(lasagne)).toMatchObject([lasagne]);
		expect(forgetful).not.toHaveProperty("restore");
	},
);
