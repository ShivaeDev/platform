import { Effect } from "effect";
import { SqlClient } from "effect/sql";
import { answered } from "@shivaedev/test-story/server/answers.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { everyOrder } from "#server/everyOrder.ts";
import { makePostgresTestLayer } from "#server/postgres.ts";
import { withIsolatedDatabase } from "#server/withIsolatedDatabase.ts";
import { failureOf } from "#test/outcome.ts";
import { itemsDatabase, itemValue, testDatabase, writeItem } from "#test/postgres.ts";

const claims = {
	"asks PostgreSQL whether it is free as it takes it": Effect.fnUntraced(function* (name: string) {
		const sql = yield* SqlClient.SqlClient;
		const taken = yield* sql`update items set value = ${name} where id = 1 and value = 'seed' returning id`;
		return yield* taken.length > 0 ? Effect.succeed("has it") : Effect.fail("full");
	}),
	"looks whether it is free and then takes it": Effect.fnUntraced(function* (name: string) {
		if ((yield* itemValue) !== "seed") {
			return yield* Effect.fail("full");
		}
		yield* writeItem(name);
		return "has it";
	}),
};

const lockBoth = Effect.fnUntraced(function* (first: number, second: number) {
	const sql = yield* SqlClient.SqlClient;
	yield* sql`select id from items where id = ${first} for update`;
	yield* sql`select id from items where id = ${second} for update`;
	return "has both";
});

export const orders = storyKit({
	around: withIsolatedDatabase,
	create: () => Effect.succeed({}),
	layer: makePostgresTestLayer({ ...itemsDatabase, maxConnections: 4 }),
	name: "statement orders",
	runIf: testDatabase,
	stages: [],
	verbs: (_engine, story) => ({
		claimAtOnce: (names: readonly string[], way: keyof typeof claims) => {
			story.tell(`${names.join(", ")} want the last place at once, and each ${way}`);
			return answered(
				everyOrder({ calls: names.map((name) => () => claims[way](name)), ending: () => itemValue, given: writeItem("seed") }),
				failureOf,
			);
		},
		lockTwoItems: () => {
			story.tell("two calls lock the same two items, each beginning with another one");
			return Effect.gen(function* () {
				const sql = yield* SqlClient.SqlClient;
				yield* sql`insert into items values (2, 'second')`;
				return yield* answered(
					everyOrder({
						calls: [() => sql.withTransaction(lockBoth(1, 2)), () => sql.withTransaction(lockBoth(2, 1))],
						ending: () => itemValue,
						given: Effect.void,
					}),
					failureOf,
				);
			});
		},
	}),
});
