import { Effect } from "effect";
import { SqlClient } from "effect/sql";
import { tableExists } from "#tableExists.ts";

// The host adds this schema component to every application's migrations: coordinateWorkerRelease keeps its rows there.
export function workerTable(ledger = "effect_sql_migrations") {
	const name = `${ledger}_workers`;
	return {
		apply: Effect.gen(function* () {
			const sql = yield* SqlClient.SqlClient;
			yield* sql.withTransaction(
				Effect.gen(function* () {
					// Without the lock, "if not exists" fails for one of two servers that start at the same moment.
					yield* sql`select pg_advisory_xact_lock(hashtextextended(${name}, 0))`;
					yield* sql`create table if not exists ${sql(name)} (
						process_id text primary key,
						release text not null,
						heartbeat timestamptz not null
					)`;
					yield* sql`alter table ${sql(name)} add column if not exists began_at timestamptz not null default clock_timestamp()`;
				}),
			);
		}),
		name: "worker releases",
		pending: Effect.gen(function* () {
			const sql = yield* SqlClient.SqlClient;
			if (!(yield* tableExists(sql`${sql(name)}`))) {
				return `the table ${name} is missing`;
			}
			const columns = yield* sql`select where exists (
				select from pg_attribute where attrelid = to_regclass(${sql`${sql(name)}`.compile()[0]}) and attname = 'began_at'
			)`;
			return columns.length === 0 ? `the column began_at of ${name} is missing` : undefined;
		}),
	};
}
