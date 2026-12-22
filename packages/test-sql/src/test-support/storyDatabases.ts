import { Clock, Effect, Stream } from "effect";
import { TestClock } from "effect/testing";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { watchedClock } from "@shivaedev/test-story/server/watchedClock.ts";
import { makePostgresTestLayer } from "#server/postgres.ts";
import { storyDatabase } from "#server/storyDatabase.ts";
import { withIsolatedDatabase } from "#server/withIsolatedDatabase.ts";
import { items, itemsDatabase, testDatabase } from "#test/postgres.ts";
import { tableNames } from "#test/tableNames.ts";

export const storyDatabases = storyKit({
	after: {
		app: (engine) =>
			Effect.map(tableNames, (tables) => {
				engine.tablesAtStart = tables;
			}),
		database: ({ database }) => database.acquire,
	},
	clock: "test",
	*create() {
		const engine: { readonly database: Effect.Success<ReturnType<typeof storyDatabase>>; sleeps: number; tablesAtStart: readonly string[] } = {
			database: yield* storyDatabase(),
			sleeps: 0,
			tablesAtStart: ["not started"],
		};
		const clock = yield* watchedClock;
		yield* Stream.runForEach(clock.sleepStarts, () =>
			Effect.sync(() => {
				engine.sleeps += 1;
			}),
		).pipe(Effect.forkScoped);
		return engine;
	},
	inspect: ({ sleeps, tablesAtStart }) => ({ sleeps, tablesAtStart }),
	layer: makePostgresTestLayer(itemsDatabase),
	name: "story database",
	runIf: testDatabase,
	stages: ["database", "app"],
	verbs: (engine, story) => ({
		hundredDaysPass: () => {
			story.tell("100 days pass while the story's database stays open");
			return TestClock.adjust("100 days");
		},
		items: () => {
			story.tell("the story reads the items");
			return items;
		},
		storyTime: () => {
			story.tell("the story reads the time in its database's services");
			return Clock.currentTimeMillis;
		},
		tablesAtAppStart: () => {
			story.tell("the story reads which tables the app found when it started");
			return Effect.sync(() => engine.tablesAtStart);
		},
		tablesInMigratedClone: () => {
			story.tell("the story opens a migrated clone and reads its tables");
			return withIsolatedDatabase(tableNames, { template: "migrated" });
		},
		timersOnStoryClock: () => {
			story.tell("the story reads how many timers were started on its clock");
			return Effect.sync(() => engine.sleeps);
		},
	}),
});

export const firstDeployment = storyDatabases.trait("database", "the app has never been deployed", ({ database }) => {
	database.select("empty");
});
