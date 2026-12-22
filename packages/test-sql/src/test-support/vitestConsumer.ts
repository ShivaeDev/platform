import { Effect } from "effect";
import { SqlClient } from "effect/sql";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { PostgresTestDatabase } from "#server/database.ts";
import { makePostgresTestLayer } from "#server/postgres.ts";
import { withIsolatedDatabase } from "#server/withIsolatedDatabase.ts";
import { withTestTransaction } from "#server/withTestTransaction.ts";
import { items, itemsDatabase, throughAnotherConnection, writeItem } from "#test/postgres.ts";

const vitestConsumer = storyKit({
	around: withTestTransaction,
	clock: "test",
	*create() {
		const sql = yield* SqlClient.SqlClient;
		yield* Effect.acquireRelease(sql`insert into items values (2, 'harness')`, () => Effect.orDie(sql`insert into items values (3, 'finalizer')`));
	},
	layer: makePostgresTestLayer(itemsDatabase),
	name: "database consumer",
	stages: [],
	verbs: (_engine, story) => ({
		inIsolatedBlock: <A, E, R>(effect: Effect.Effect<A, E, R>) => {
			story.tell("the story opens an isolated block");
			return withIsolatedDatabase(effect);
		},
		items: () => {
			story.tell("the story reads its items");
			return items;
		},
		itemsThroughAnotherConnection: () => {
			story.tell("another connection reads the items of the same database");
			return Effect.flatMap(PostgresTestDatabase, ({ url }) => throughAnotherConnection(url, items));
		},
		writeItem: (value: string) => {
			story.tell(`the story writes the item "${value}"`);
			return writeItem(value);
		},
	}),
});

vitestConsumer.it("writes an item", [], function* ({ items: readItems, writeItem: write }, context) {
	yield* write("body");
	context.task.meta.items = yield* readItems();
});

vitestConsumer.it("commits in an isolated block", [], function* ({ inIsolatedBlock, itemsThroughAnotherConnection, writeItem: write }, context) {
	context.task.meta.items = yield* inIsolatedBlock(Effect.andThen(write("committed"), itemsThroughAnotherConnection()));
});

vitestConsumer.it("reads the items after both", [], function* ({ items: readItems }, context) {
	context.task.meta.items = yield* readItems();
});
