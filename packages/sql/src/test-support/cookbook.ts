import { DateTime, Effect, Schema } from "effect";
import { Model } from "effect/schema";
import { SqlClient } from "effect/sql";
import * as TestClock from "effect/testing/TestClock";
import { bucket } from "@shivaedev/changes/buckets.ts";
import { collection, readKeys } from "@shivaedev/changes/keys.ts";
import { ReadRecorder } from "@shivaedev/changes/readRecorder.ts";
import { emptyPostgres } from "@shivaedev/test-sql/server/emptyPostgres.ts";
import { withIsolatedDatabase } from "@shivaedev/test-sql/server/withIsolatedDatabase.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { eraseDeletedRows } from "#eraseDeletedRows.ts";
import { keepDeleted } from "#keepDeleted.ts";
import { readSql } from "#readSql.ts";
import { makeRepository } from "#repository.ts";
import { announcedKeys } from "#test/announcedKeys.ts";
import { attempt } from "#test/outcome.ts";
import { testDatabase } from "#test/postgres.ts";

class Recipe extends Model.Class<Recipe>("Recipe")({
	cook: bucket(Schema.String),
	id: Model.Field({ json: Schema.Number, select: Schema.Number, update: Schema.Number }),
	name: Schema.String,
}) {}

const Step = Schema.Struct({ recipe: Schema.String, text: Schema.String });
const Text = Schema.Struct({ text: Schema.String });
const Shelf = Schema.Struct({ name: Schema.String, shelf: Schema.String });

const recipesOf = collection("recipes", Schema.Number, { cook: Schema.String });

const cookbookEngine = Effect.gen(function* () {
	const sql = yield* SqlClient.SqlClient;
	yield* sql`create table recipes (
		id integer generated always as identity primary key, cook text not null, name text not null, pinned boolean not null default false,
		constraint recipes_name_key unique (cook, name) include (id), constraint recipes_cook_key unique (id, cook)
	)`;
	yield* sql`create unique index recipes_pinned_key on recipes (cook) where pinned`;
	yield* sql`create table steps (recipe_id integer not null references recipes (id) on delete cascade, text text not null)`;
	yield* keepDeleted("recipes");
	return { recipes: yield* makeRepository(Recipe, { collection: recipesOf, keepsDeleted: true }), sql };
});

export const cookbook = storyKit({
	around: withIsolatedDatabase,
	clock: "test",
	create: () => cookbookEngine,
	layer: emptyPostgres(testDatabase.url),
	name: "a cookbook that keeps deleted recipes",
	runIf: testDatabase,
	stages: ["recipes"],
	verbs: ({ recipes, sql }, story) => ({
		addsRecipe: (cook: string, name: string) => {
			story.tell(`${cook} adds ${name}`);
			return attempt(Effect.as(recipes.insert({ cook, name }), "added"));
		},
		bringsBack: (cook: string, name: string) => {
			story.tell(`${cook} brings ${name} back`);
			return attempt(Effect.map(recipes.restore({ cook, name }), (rows) => rows.map((row) => row.name)));
		},
		daysPass: (days: number) => {
			story.tell(`${days} days pass, and the daily job runs`);
			return Effect.andThen(TestClock.adjust(`${days} days`), eraseDeletedRows());
		},
		deletes: (cook: string, name: string) => {
			story.tell(`${cook} deletes ${name}`);
			return recipes.delete({ cook, name });
		},
		keepsDeletedCupboards: () => {
			story.tell("a migration keeps deleted cupboards, although their jars hold them back");
			return attempt(
				Effect.gen(function* () {
					yield* sql`create table cupboards (id integer primary key)`;
					yield* sql`create table jars (cupboard_id integer references cupboards (id))`;
					yield* keepDeleted("cupboards");
				}),
			);
		},
		laterMigrationAddsShelf: Effect.fnUntraced(function* () {
			story.tell("a later migration adds a column");
			yield* sql`alter table recipes_with_deleted add column shelf text not null default 'top'`;
			yield* keepDeleted("recipes");
		}),
		recentlyDeleted: (cook: string) =>
			Effect.map(recipes.recentlyDeleted({ where: { cook } }), (rows) =>
				rows.map(({ deletedAt, name }) => `${name}, ${DateTime.formatIsoDate(deletedAt)}`),
			),
		recipesOf: (cook: string) =>
			Effect.map(recipes.findMany({ orderBy: { direction: "asc", field: "id" }, where: { cook } }), (rows) => rows.map(({ name }) => name)),
		screensThatFollow: Effect.fnUntraced(function* (cook: string, act: "bring back" | "delete", name: string) {
			story.tell(`${cook}'s two screens are open, and ${cook} chooses "${act}" for ${name}`);
			const screens = {
				"recently deleted": recipes.recentlyDeleted({ where: { cook } }),
				recipes: recipes.findMany({ where: { cook } }),
			};
			const listening = yield* Effect.forEach(Object.entries(screens), ([screen, read]) =>
				Effect.gen(function* () {
					const keys: string[] = [];
					yield* Effect.provideService(read, ReadRecorder, (recorded) => Effect.sync(() => keys.push(...readKeys(recorded))));
					return { keys, screen };
				}),
			);
			const announced = announcedKeys();
			yield* Effect.provide(act === "delete" ? recipes.delete({ cook, name }) : Effect.asVoid(recipes.restore({ cook, name })), announced.layer);
			return listening.filter(({ keys }) => keys.some((key) => announced.keys.includes(key))).map(({ screen }) => screen);
		}),
		shelves: () => readSql(Shelf)`select name, shelf from recipes order by name`,
		stepsShown: () =>
			Effect.map(readSql(Step)`select r.name as recipe, s.text from steps s join recipes r on r.id = s.recipe_id order by s.text`, (rows) =>
				rows.map(({ recipe, text }) => `${recipe}: ${text}`),
			),
		stepsStored: () => Effect.map(readSql(Text)`select text from steps order by text`, (rows) => rows.map(({ text }) => text)),
	}),
});

export function recipesWithSteps(cook: string, recipes: Readonly<Record<string, readonly string[]>>) {
	return cookbook.trait("recipes", `${cook} has ${Object.keys(recipes).join(" and ")}`, ({ recipes: rows, sql }) =>
		Effect.forEach(Object.entries(recipes), ([name, steps]) =>
			Effect.flatMap(rows.insert({ cook, name }), ({ id }) =>
				Effect.forEach(steps, (text) => sql`insert into steps (recipe_id, text) values (${id}, ${text})`),
			),
		),
	);
}
