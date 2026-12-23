import { Migrator } from "effect/sql";
import { pgBossSchema } from "@shivaedev/jobs/server/schema.ts";
import { postgresTestUrl } from "@shivaedev/test-sql/server/adapters/postgresTestUrl.ts";
import { emptyPostgres } from "@shivaedev/test-sql/server/emptyPostgres.ts";
import { makePostgresTestLayer } from "@shivaedev/test-sql/server/postgres.ts";

export const testDatabase = postgresTestUrl("PLATFORM_JOBS_TEST_DATABASE_URL");
export const postgresLayer = emptyPostgres(testDatabase.url);
export const jobsPostgresLayer = makePostgresTestLayer({
	migrations: { components: [pgBossSchema()], loader: Migrator.fromRecord({}), lockTimeout: "5 seconds" },
	url: testDatabase.url,
});
