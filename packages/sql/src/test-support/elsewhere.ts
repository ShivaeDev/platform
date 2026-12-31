import * as PgClient from "@effect/sql-pg/PgClient";
import { Context, Effect, Layer } from "effect";
import { SqlClient } from "effect/sql";
import { PostgresTestDatabase } from "@shivaedev/test-sql/server/database.ts";
import { type PostgresOptions, postgresLayer } from "#postgresLayer.ts";

// A second client on the story's database: another host, or somebody else who works at the same time.
export const elsewhere = Effect.fnUntraced(function* (options: Partial<PostgresOptions> = {}) {
	const { url } = yield* PostgresTestDatabase;
	const sql = Context.get(yield* Layer.build(Layer.fresh(postgresLayer(url, { maxConnections: 6, ...options }))), PgClient.PgClient);
	return { on: Effect.provideService(SqlClient.SqlClient, sql), sql };
});
