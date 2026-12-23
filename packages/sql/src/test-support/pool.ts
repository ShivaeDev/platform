import * as PgClient from "@effect/sql-pg/PgClient";
import { Effect } from "effect";
import { SqlClient } from "effect/sql";
import { spanRecorder } from "@shivaedev/test-story/server/spanRecorder.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { onPostgres } from "#test/engines.ts";
import { endingOf } from "#test/outcome.ts";
import { ownTable, uniqueTable } from "#test/writeTables.ts";

export const pool = storyKit({
	...onPostgres,
	create: () =>
		Effect.gen(function* () {
			const sql = yield* SqlClient.SqlClient;
			const orders = uniqueTable("pool_orders");
			yield* ownTable(sql, orders, sql`id integer primary key`);
			return { orders, pg: yield* PgClient.PgClient, recorder: yield* spanRecorder, sql };
		}),
	name: "client",
	stages: [],
	verbs: ({ orders, pg, recorder, sql }, story) => ({
		amountAsText: (amount: string) =>
			Effect.gen(function* () {
				story.tell(`the client reads ${amount} as numeric through its text protocol`);
				const { fields, values } = yield* pg.queryTextValues("select $1::numeric as amount", [amount]);
				return { names: fields.map(({ name }) => name), values };
			}),
		batchOrders: (ids: readonly number[]) =>
			Effect.suspend(() => {
				story.tell(`one batch saves the orders ${ids.join(" and ")}`);
				return endingOf(sql.batch(ids.map((id) => sql`insert into ${sql(orders)} (id) values (${id})`)));
			}),
		databaseAskedAndTraced: () =>
			Effect.gen(function* () {
				story.tell("a traced query asks PostgreSQL for the name of its database");
				const [row] = yield* sql<{ readonly name: string }>`select current_database() as name`.pipe(Effect.withTracer(recorder.tracer));
				return { asked: row?.name, traced: recorder.spans.map((span) => span.attributes.get("db.namespace")) };
			}),
		ordersAsTextInsideTransaction: () =>
			Effect.gen(function* () {
				story.tell("a transaction saves order 7 and reads the orders as text before it commits");
				yield* sql`insert into ${sql(orders)} (id) values (7)`;
				return (yield* pg.queryTextValues(`select id from "${orders}" order by id`)).values;
			}).pipe(sql.withTransaction),
		storedOrders: () => Effect.map(sql<{ readonly id: number }>`select id from ${sql(orders)} order by id`, (rows) => rows.map(({ id }) => id)),
	}),
});
