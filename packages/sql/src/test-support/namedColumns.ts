import * as PgClient from "@effect/sql-pg/PgClient";
import { Context, Effect, Layer, Schema } from "effect";
import { Model } from "effect/schema";
import { PostgresTestDatabase } from "@shivaedev/test-sql/server/database.ts";
import { clientOptions, type SqlNameTransforms } from "#clientOptions.ts";
import { jsonb } from "#jsonb.ts";
import { makeRepository } from "#test/makeRepository.ts";
import { sqlStory } from "#test/sqlStory.ts";

class Row extends Model.Class<Row>("Row")({ createdAt: Schema.Date, id: Schema.Int }) {}

class Basket extends Model.Class<Basket>("Basket")({ id: Schema.Int, itemCounts: jsonb(Schema.Record(Schema.String, Schema.Int)) }) {}

// Effect's own PostgreSQL client with our options, for an application that builds its client itself.
const nativeClient = Effect.fnUntraced(function* () {
	const { url } = yield* PostgresTestDatabase;
	return Context.get(yield* Layer.build(PgClient.layer(clientOptions({ url }))), PgClient.PgClient);
});

export function namedColumns(name: string, createdAt: string, client: SqlNameTransforms) {
	return sqlStory({
		client,
		name,
		repositories: Effect.all({
			baskets: makeRepository(Basket, { table: "baskets" }),
			rows: makeRepository(Row, { conflictColumns: ["id"], table: "rows" }),
		}),
		tables: `create table baskets (id integer primary key, item_counts jsonb not null);
			create table rows (id integer primary key, "${createdAt}" timestamptz not null)`,
		verbs: { nativeClient },
	});
}

export const snakeCase = namedColumns("snake_case column names", "created_at", clientOptions({}));
