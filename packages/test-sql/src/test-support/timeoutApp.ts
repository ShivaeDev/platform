import { Effect } from "effect";
import { SqlClient } from "effect/sql";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { PostgresTestDatabase } from "#server/database.ts";
import { makePostgresTestLayer } from "#server/postgres.ts";
import { withIsolatedDatabase } from "#server/withIsolatedDatabase.ts";
import { attempt } from "#test/outcome.ts";
import { currentDatabase, itemsDatabase, writeItem } from "#test/postgres.ts";

let previous: { readonly database: string; lastWrite: string } | undefined;

const observePrevious = Effect.gen(function* () {
	if (previous === undefined) {
		return;
	}
	const sql = yield* SqlClient.SqlClient;
	yield* (yield* PostgresTestDatabase).awaitCleanup;
	const databases = yield* sql`select 1 from pg_database where datname = ${previous.database}`;
	const sessions = yield* sql`select 1 from pg_stat_activity where datname = ${previous.database}`;
	return { database: databases.length > 0 ? "exists" : "dropped", lastWrite: previous.lastWrite, sessions: sessions.length };
});

export type PreviousStory = Effect.Success<typeof observePrevious>;

let found: PreviousStory;

export const timeoutApp = storyKit({
	around: (story) =>
		Effect.gen(function* () {
			found = yield* observePrevious;
			return yield* withIsolatedDatabase(story);
		}),
	clock: "test",
	*create() {
		const running = { database: yield* currentDatabase, lastWrite: "not attempted" };
		previous = running;
		yield* Effect.addFinalizer(() =>
			Effect.map(attempt(writeItem("closed")), (outcome) => {
				running.lastWrite = outcome;
			}),
		);
	},
	layer: makePostgresTestLayer(itemsDatabase),
	name: "timeout app",
	stages: [],
	verbs: (_engine, story) => ({
		hang: () => {
			story.tell("the application waits for something that never comes");
			return Effect.never;
		},
		previousStory: () => {
			story.tell("the story reads what the story before it left when this one started");
			return Effect.sync(() => found);
		},
	}),
});
