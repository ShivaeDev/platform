import { Effect } from "effect";
import { Migrator, SqlClient } from "effect/sql";

// The apps copied this statement from the rate-limit package, which had no component of its own.
const copiedRateLimits = SqlClient.SqlClient.use(
	(sql) => sql`create table rate_limit_windows (key text primary key, count bigint not null, expires_at double precision not null)`,
);

export function migrationLoader(table: string, applied: "all" | "all and the copied rate limits" | "initial" = "all") {
	const initial = SqlClient.SqlClient.use((sql) => sql`create table ${sql(table)} (id integer primary key)`);
	return Migrator.fromRecord(
		applied === "initial"
			? { "001_initial": initial }
			: {
					"001_initial": initial,
					"002_ready": Effect.gen(function* () {
						const sql = yield* SqlClient.SqlClient;
						yield* sql`alter table ${sql(table)} add column ready boolean not null default true`;
					}),
					...(applied === "all" ? {} : { "003_rate_limits": copiedRateLimits }),
				},
	);
}
