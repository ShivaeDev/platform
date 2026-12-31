import { Effect, Fiber } from "effect";
import { SqlClient } from "effect/sql";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { heldLock } from "#server/heldLock.ts";
import { makePostgresTestLayer } from "#server/postgres.ts";
import { waitForBlockedSessions } from "#server/waitForBlockedSessions.ts";
import { withIsolatedDatabase } from "#server/withIsolatedDatabase.ts";
import { attempt } from "#test/outcome.ts";
import { itemsDatabase, itemValue, testDatabase, writeItem } from "#test/postgres.ts";

const lockItem = Effect.flatMap(SqlClient.SqlClient, (sql) => sql`select id from items where id = 1 for update`);

export const locks = storyKit({
	around: withIsolatedDatabase,
	create: () => Effect.succeed({}),
	layer: makePostgresTestLayer({ ...itemsDatabase, maxConnections: 3 }),
	name: "locks",
	runIf: testDatabase,
	stages: [],
	verbs: (_engine, story) => ({
		holdsMissingTable: () => {
			story.tell("a story holds a table that does not exist");
			return attempt(Effect.flatMap(SqlClient.SqlClient, (sql) => heldLock(sql`lock table nothing`)));
		},
		itemValue: () => itemValue,
		savesBehindLock: Effect.fnUntraced(function* (value: string) {
			story.tell(`the story holds the item, ${value} is saved, and PostgreSQL blocks the save`);
			const lock = yield* heldLock(lockItem);
			const save = yield* Effect.forkScoped(writeItem(value));
			yield* waitForBlockedSessions(lock.pid);
			return { release: Effect.andThen(lock.release, Fiber.join(save)) };
		}),
	}),
});
