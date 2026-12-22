import { postgresTestUrl } from "@shivaedev/test-sql/server/adapters/postgresTestUrl.ts";
import { makePostgresTestLayer } from "@shivaedev/test-sql/server/postgres.ts";
import { migrations } from "#test/notes/tables.ts";

export const testDatabase = postgresTestUrl("PLATFORM_SQL_TEST_DATABASE_URL");
export const migratedNotes = makePostgresTestLayer({ migrations: { ...migrations, lockTimeout: "5 seconds" }, url: testDatabase.url });
