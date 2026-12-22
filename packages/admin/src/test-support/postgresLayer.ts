import { postgresTestUrl } from "@shivaedev/test-sql/server/adapters/postgresTestUrl.ts";
import { emptyPostgres } from "@shivaedev/test-sql/server/emptyPostgres.ts";

export const testDatabase = postgresTestUrl("PLATFORM_JOBS_TEST_DATABASE_URL");
export const postgresLayer = emptyPostgres(testDatabase.url);
