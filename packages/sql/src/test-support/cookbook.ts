import { Effect, Layer, Schema } from "effect";
import { Model } from "effect/schema";
import * as TestClock from "effect/testing/TestClock";
import { bucket } from "@shivaedev/changes/buckets.ts";
import { collection } from "@shivaedev/changes/keys.ts";
import { defineRepository } from "#defineRepository.ts";
import { eraseDeletedRows } from "#eraseDeletedRows.ts";
import { keepDeleted } from "#keepDeleted.ts";
import { Generated } from "#test/Generated.ts";
import { sqlStory } from "#test/sqlStory.ts";

class Recipe extends Model.Class<Recipe>("Recipe")({ cook: bucket(Schema.String), id: Generated, name: Schema.String }) {}

const table = collection("recipes", Schema.Number, { cook: Schema.String });
const Recipes = defineRepository(Recipe, { keepsDeleted: true, table });
const Forgetful = defineRepository(Recipe, { table });

export const cookbook = sqlStory({
	name: "a cookbook that keeps deleted recipes",
	repositories: Effect.all({ forgetful: Forgetful, recipes: Recipes }).pipe(Effect.provide(Layer.merge(Recipes.layer, Forgetful.layer))),
	tables: `create table recipes (id integer generated always as identity primary key, cook text not null, name text not null,
			pinned boolean not null default false,
			constraint recipes_name_key unique (cook, name) include (id), constraint recipes_cook_key unique (id, cook));
		create unique index recipes_pinned_key on recipes (cook) where pinned;
		create table steps (recipe_id integer not null references recipes (id) on delete cascade, text text not null)`,
	verbs: { daysPass: (days: number) => Effect.andThen(TestClock.adjust(`${days} days`), eraseDeletedRows()) },
});

export const twoRecipes = cookbook.trait(
	"rows",
	"alice has Lasagne, with the steps bake and layer, and Ramen, with the step simmer",
	({ repositories: { recipes }, sql }) =>
		keepDeleted("recipes").pipe(
			Effect.andThen(
				recipes.insertMany([
					{ cook: "alice", name: "Lasagne" },
					{ cook: "alice", name: "Ramen" },
				]),
			),
			Effect.andThen(sql`insert into steps (recipe_id, text) values (1, 'bake'), (1, 'layer'), (2, 'simmer')`),
		),
);
