import { Effect, Schema } from "effect";
import { SqlClient } from "effect/sql";
import { readSql } from "@shivaedev/sql/readSql.ts";
import { type ObserveOptions, observeUntil } from "#server/observeUntil.ts";

export const waitForBlockedSessions = Effect.fn("PostgresTest.waitForBlockedSessions")(function* (holderPid: number, options?: ObserveOptions) {
	const sql = yield* SqlClient.SqlClient;
	const blocked = sql`select pg_stat_clear_snapshot()`.pipe(
		Effect.andThen(
			readSql(Schema.Struct({ pid: Schema.Number }))`select pid from pg_stat_activity
			where datname = current_database() and ${holderPid} = any(pg_blocking_pids(pid))
			order by pid`,
		),
	);
	return yield* observeUntil(blocked, (rows) => rows.length > 0, `a session to block behind backend ${holderPid}`, options);
});
