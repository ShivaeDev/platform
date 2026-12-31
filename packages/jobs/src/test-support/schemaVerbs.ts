import { Effect, Redacted } from "effect";
import { Migrator, SqlClient } from "effect/sql";
import { getRollbackPlans, PgBoss } from "pg-boss";
import { assertPostgresMigrations } from "@shivaedev/sql/assertPostgresMigrations.ts";
import { migratePostgres } from "@shivaedev/sql/migrations.ts";
import { PostgresTestDatabase } from "@shivaedev/test-sql/server/database.ts";
import { heldLock } from "@shivaedev/test-sql/server/heldLock.ts";
import { observeUntil } from "@shivaedev/test-sql/server/observeUntil.ts";
import { pgBossSchema } from "#server/schema.ts";
import { answer } from "#test/engine.ts";

const loader = Migrator.fromRecord({});

const plainPgBoss = Effect.fnUntraced(function* <A>(schema: string, migrate: boolean, use: (client: PgBoss) => Promise<A>) {
	const { url } = yield* PostgresTestDatabase;
	return yield* Effect.acquireUseRelease(
		Effect.promise(() => new PgBoss({ connectionString: Redacted.value(url), migrate, schedule: false, schema, supervise: false }).start()),
		(client) => Effect.promise(() => use(client)),
		(client) => Effect.promise(() => client.stop()),
	);
});

// Each story names a schema of its own in the shared database.
export const schemaVerbs = {
	cancelsIndexBuild: Effect.fnUntraced(function* () {
		const sql = yield* SqlClient.SqlClient;
		const [build] = yield* observeUntil(
			sql<{ pid: number }>`SELECT pid FROM pg_stat_progress_create_index
				WHERE datid = (SELECT oid FROM pg_database WHERE datname = current_database()) AND phase = 'waiting for old snapshots'`,
			(builds) => builds.length === 1,
			"the index build waiting for the held snapshot",
			{ stableReads: 1 },
		);
		yield* sql`SELECT pg_cancel_backend(${build?.pid})`;
	}),
	checks: (schema: string) => answer(assertPostgresMigrations({ components: [pgBossSchema({ schema })], loader })),
	dropsSchema: (schema: string) => Effect.flatMap(SqlClient.SqlClient, (sql) => sql`DROP SCHEMA IF EXISTS ${sql(schema)} CASCADE`),
	holdsSnapshot: () =>
		Effect.flatMap(SqlClient.SqlClient, (sql) =>
			heldLock(Effect.andThen(sql`SET TRANSACTION ISOLATION LEVEL REPEATABLE READ`, sql`SELECT txid_current()`)),
		),
	indexes: (schema: string, pattern: string) =>
		Effect.flatMap(
			SqlClient.SqlClient,
			(sql) => sql<{ readonly valid: boolean }>`SELECT indisvalid AS valid
				FROM pg_index JOIN pg_class ON pg_class.oid = indexrelid JOIN pg_namespace ON pg_namespace.oid = relnamespace
				WHERE nspname = ${schema} AND relname ~ ${pattern}`,
		),
	installs: (schema: string) => answer(pgBossSchema({ schema }).apply),
	installsPlainPgBoss: (schema: string) => plainPgBoss(schema, true, async () => undefined),
	migrates: (schema: string) => answer(migratePostgres({ components: [pgBossSchema({ schema })], loader, lockTimeout: "5 seconds" })),
	rollsBackTo: (schema: string, version: number) =>
		plainPgBoss(schema, false, async (client) => {
			const db = client.getDb();
			for (let current = (await client.schemaVersion()) ?? version; current > version; current -= 1) {
				await db.executeSql(getRollbackPlans(schema, current));
			}
			// The installation may have built its indexes only seconds ago, and pg-boss pauses between two rounds of builds.
			await db.executeSql(`UPDATE ${schema}.version SET bam_on = NULL`);
		}),
	skipsPauseBetweenBuilds: (schema: string) =>
		Effect.flatMap(SqlClient.SqlClient, (sql) => sql`UPDATE ${sql(schema)}.${sql("version")} SET bam_on = NULL`),
	version: Effect.fnUntraced(function* (schema: string, becomes?: number) {
		const sql = yield* SqlClient.SqlClient;
		const table = sql`${sql(schema)}.${sql("version")}`;
		yield* becomes === undefined ? Effect.void : sql`UPDATE ${table} SET version = ${becomes}`;
		const [row] = yield* sql<{ readonly version: number }>`SELECT version FROM ${table}`;
		return row?.version;
	}),
};
