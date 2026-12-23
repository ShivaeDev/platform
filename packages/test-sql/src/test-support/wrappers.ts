import { Effect } from "effect";
import { SqlClient } from "effect/sql";
import { transact } from "@shivaedev/sql/transact.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { PostgresTestDatabase } from "#server/database.ts";
import { makePostgresTestLayer } from "#server/postgres.ts";
import { withIsolatedDatabase } from "#server/withIsolatedDatabase.ts";
import { withTestTransaction } from "#server/withTestTransaction.ts";
import { attempt } from "#test/outcome.ts";
import { currentDatabase, items, itemsDatabase, testDatabase, writeItem } from "#test/postgres.ts";
import { withCatalogClock } from "#test/withCatalogClock.ts";

type Ending = "fails" | "dies";

function ends(ending: Ending) {
	return ending === "fails" ? Effect.fail("rejected") : Effect.die(new Error("assertion failed"));
}

export const wrappers = storyKit({
	around: withCatalogClock,
	clock: "test",
	create: () => Effect.succeed({ blockDatabase: "" }),
	inspect: ({ blockDatabase }) => ({ blockDatabase }),
	layer: makePostgresTestLayer(itemsDatabase),
	name: "test wrappers",
	runIf: testDatabase,
	stages: [],
	verbs: (engine, story) => ({
		blockDatabase: () => {
			story.tell("the story awaits cleanup and checks whether the isolated block's database remains");
			return Effect.gen(function* () {
				yield* (yield* PostgresTestDatabase).awaitCleanup;
				const sql = yield* SqlClient.SqlClient;
				const rows = yield* sql`select 1 from pg_database where datname = ${engine.blockDatabase}`;
				return rows.length > 0 ? "exists" : "dropped";
			});
		},
		inRollbackTest: <A, E, R>(effect: Effect.Effect<A, E, R>) => {
			story.tell("a rollback test runs");
			return withTestTransaction(effect);
		},
		isolatedBlockThat: (ending: Ending) => {
			story.tell(`an isolated block ${ending}`);
			return attempt(
				withIsolatedDatabase(
					Effect.gen(function* () {
						engine.blockDatabase = yield* currentDatabase;
						yield* ends(ending);
					}),
				),
			);
		},
		items: () => {
			story.tell("the story reads the items");
			return items;
		},
		nestedTransactionFails: (value: string) => {
			story.tell(`a nested transaction writes "${value}" and fails`);
			return Effect.ignore(transact(Effect.andThen(writeItem(value), Effect.fail("rejected"))));
		},
		rollbackTestThat: (ending: Ending) => {
			story.tell(`a rollback test writes an item and ${ending}`);
			return attempt(withTestTransaction(Effect.andThen(writeItem("temporary"), ends(ending))));
		},
		writeItem: (value: string) => {
			story.tell(`the story writes the item "${value}"`);
			return writeItem(value);
		},
	}),
});
