import { Migrator } from "effect/sql";
import { postgresTestUrl } from "@shivaedev/test-sql/server/adapters/postgresTestUrl.ts";
import { makePostgresTestLayer } from "@shivaedev/test-sql/server/postgres.ts";
import { migrateBetterAuth } from "#server/better-auth/migrate.ts";
import { providerOptions } from "#test/rpc/harness.ts";

export const testDatabase = postgresTestUrl("PLATFORM_SQL_TEST_DATABASE_URL");
export const postgres = makePostgresTestLayer({
	fixtures: migrateBetterAuth({ options: providerOptions }),
	migrations: { loader: Migrator.fromRecord({}), lockTimeout: "5 seconds" },
	url: testDatabase.url,
});
