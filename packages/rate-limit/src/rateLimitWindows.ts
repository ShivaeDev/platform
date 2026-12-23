import { Effect } from "effect";
import { SqlClient } from "effect/sql";

// The host adds this schema component to every application's migrations, after the application's own: some of them create the table themselves.
export const rateLimitWindows = {
	apply: Effect.gen(function* () {
		const sql = yield* SqlClient.SqlClient;
		// Without the lock, "if not exists" fails for one of two servers that start at the same moment.
		yield* sql`select pg_advisory_xact_lock(hashtextextended('@shivaedev/rate-limit', 0))`;
		yield* sql`create table if not exists rate_limit_windows (
			key text primary key,
			count bigint not null,
			expires_at double precision not null
		)`;
	}).pipe((create) => Effect.flatMap(SqlClient.SqlClient, (sql) => sql.withTransaction(create))),
	name: "rate limits",
	pending: Effect.gen(function* () {
		const sql = yield* SqlClient.SqlClient;
		const tables = yield* sql`select where to_regclass('rate_limit_windows') is not null`;
		return tables.length === 0 ? "the table rate_limit_windows is missing" : undefined;
	}),
};
