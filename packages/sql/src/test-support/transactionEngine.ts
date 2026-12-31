import { Context, Data, Effect, Layer, Schema } from "effect";
import * as Reactivity from "effect/reactivity/Reactivity";
import { Model } from "effect/schema";
import { SqlClient } from "effect/sql";
import type { SqlError } from "effect/sql/SqlError";
import { makeRepository } from "#repository.ts";
import { StoryLogs } from "#test/engines.ts";
import { sqlReasonOf } from "#test/outcome.ts";
import { postgresLayer } from "#test/postgres.ts";
import { ownTable, uniqueTable } from "#test/writeTables.ts";

export class Rejected extends Data.TaggedError("Rejected")<{ readonly message: string }> {}
export class Unavailable extends Data.TaggedError("Unavailable")<{ readonly message: string }> {}

export function onSqlError(error: SqlError) {
	return new Unavailable({ message: `storage unavailable after ${sqlReasonOf(error)}` });
}

class OrderRow extends Model.Class<OrderRow>("OrderRow")({ id: Schema.Int, state: Schema.String }) {}

export const transactionEngine = Effect.fnUntraced(function* () {
	const main = yield* SqlClient.SqlClient;
	const other = Context.get(yield* Layer.build(Layer.fresh(postgresLayer)), SqlClient.SqlClient);
	const tables = { notes: uniqueTable("transact_notes"), orders: uniqueTable("transact_orders"), others: uniqueTable("transact_others") };
	yield* ownTable(main, tables.orders, main`id integer primary key, state text not null default 'open'`);
	yield* ownTable(main, tables.notes, main`order_id integer references ${main(tables.orders)} (id) deferrable initially deferred`);
	yield* ownTable(other, tables.others, other`id integer primary key`);
	const orderRows = yield* makeRepository(OrderRow, { tableName: tables.orders });
	const announced: string[] = [];
	return { announced, logs: (yield* StoryLogs).logs, main, orderRows, other, reactivity: yield* Reactivity.Reactivity, tables };
});

export type TransactionEngine = Effect.Success<ReturnType<typeof transactionEngine>>;
