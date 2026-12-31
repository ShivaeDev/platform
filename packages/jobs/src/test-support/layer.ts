import { Context, Effect, Layer, Redacted } from "effect";
import { Migrator, SqlClient } from "effect/sql";
import { PgBoss } from "pg-boss";
import { postgresTestUrl } from "@shivaedev/test-sql/server/adapters/postgresTestUrl.ts";
import { PostgresTestDatabase } from "@shivaedev/test-sql/server/database.ts";
import { makePostgresTestLayer } from "@shivaedev/test-sql/server/postgres.ts";
import { pgBossSchema } from "#server/schema.ts";

export const testDatabase = postgresTestUrl("PLATFORM_JOBS_TEST_DATABASE_URL");
const { url } = testDatabase;

export const installedPostgres = makePostgresTestLayer({
	migrations: { components: [pgBossSchema()], loader: Migrator.fromRecord({}), lockTimeout: "5 seconds" },
	url,
});

// Stories in a worker share one database, so each of them starts by removing what the story before it stored.
export class StoredJobs extends Context.Service<StoredJobs, { readonly clear: Effect.Effect<void> }>()("@shivaedev/jobs/test/StoredJobs") {}

async function clear(client: PgBoss) {
	await client.deleteAllJobs();
	for (const { key, name } of await client.getSchedules()) {
		await client.unschedule(name, key);
	}
	await forgetLastCronPass(client);
	const queues = await client.getQueues();
	// pg-boss refuses to delete a dead-letter queue while another queue still names it.
	for (const { name } of [...queues.filter(({ deadLetter }) => deadLetter), ...queues.filter(({ deadLetter }) => !deadLetter)]) {
		await client.deleteQueue(name);
	}
}

async function forgetLastCronPass(client: PgBoss) {
	await client.getDb().executeSql("UPDATE pgboss.version SET cron_on = NULL");
}

export const lockJobs = Effect.flatMap(SqlClient.SqlClient, (sql) => sql`LOCK TABLE pgboss.job IN ACCESS EXCLUSIVE MODE`);

const storedJobs = Layer.effect(
	StoredJobs,
	Effect.gen(function* () {
		const database = yield* PostgresTestDatabase;
		const client = yield* Effect.acquireRelease(
			Effect.promise(() => new PgBoss({ connectionString: Redacted.value(database.url), max: 1, schedule: false, supervise: false }).start()),
			(started) => Effect.promise(() => started.stop()),
		);
		return { clear: Effect.promise(() => clear(client)) };
	}),
);

export const sharedJobsLayer = storedJobs.pipe(Layer.provideMerge(installedPostgres));
