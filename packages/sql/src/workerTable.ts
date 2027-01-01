import { Effect } from "effect";
import { SqlClient } from "effect/sql";
import { MIGRATIONS_TABLE } from "#migration.ts";
import { packageTables } from "#packageTables.ts";

// The host adds this schema component to every application's migrations: coordinateWorkerRelease keeps its rows there.
export function workerTable(ledger = MIGRATIONS_TABLE) {
	const table = `${ledger}_workers`;
	return packageTables({
		create: Effect.gen(function* () {
			const sql = yield* SqlClient.SqlClient;
			yield* sql`create table if not exists ${sql(table)} (
				process_id text primary key,
				release text not null,
				heartbeat timestamptz not null
			)`;
			yield* sql`alter table ${sql(table)} add column if not exists began_at timestamptz not null default clock_timestamp()`;
		}),
		lastTable: table,
		laterColumn: "began_at",
		name: "worker releases",
	});
}
