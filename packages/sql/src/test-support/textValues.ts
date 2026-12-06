import * as PgClient from "@effect/sql-pg/PgClient";
import { Effect } from "effect";
import { SqlClient } from "effect/sql";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { onPostgres } from "#test/engines.ts";

const textValuesEngine = Effect.fnUntraced(function* () {
	const sql = yield* SqlClient.SqlClient;
	const orders = `text_orders_${crypto.randomUUID().replaceAll("-", "")}`;
	yield* sql`create table ${sql(orders)} (id integer primary key)`;
	yield* Effect.addFinalizer(() => Effect.orDie(sql`drop table ${sql(orders)}`));
	return { orders, pg: yield* PgClient.PgClient, sql };
});

export const textValues = storyKit({
	...onPostgres,
	create: textValuesEngine,
	name: "PostgreSQL text values",
	stages: [],
	verbs: (engine, story) => ({
		amountAsText: (amount: string) =>
			Effect.gen(function* () {
				story.tell(`the client reads ${amount} as numeric through its text protocol`);
				const { fields, values } = yield* engine.pg.queryTextValues("select $1::numeric as amount", [amount]);
				return { names: fields.map(({ name }) => name), values };
			}).pipe(Effect.orDie),
		ordersSeenInsideTransaction: () =>
			Effect.gen(function* () {
				story.tell("the client writes order 7 in a transaction and reads the orders as text before it commits");
				return yield* engine.sql.withTransaction(
					Effect.gen(function* () {
						yield* engine.sql`insert into ${engine.sql(engine.orders)} (id) values (7)`;
						const { values } = yield* engine.pg.queryTextValues(`select id from "${engine.orders}" order by id`);
						return values;
					}),
				);
			}).pipe(Effect.orDie),
	}),
});
